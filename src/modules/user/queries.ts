// Database access for the user domain (A-08).
//
// NEVER import this from another module — go through service.ts. The
// no-restricted-imports rule in eslint.config.mjs enforces it, and
// src/lib/module-boundary.test.ts proves the rule fails offending imports.
//
// Every query selects an explicit column allowlist (never select *) and
// hides soft-deleted rows (deletedAt IS NULL — PRD §10.5 purge semantics).
import "server-only";

import {
  type SQL,
  and,
  count,
  desc,
  eq,
  gt,
  inArray,
  isNull,
  or,
  sql,
} from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";

import { db } from "@/db";
import type { Db } from "@/db/client";
import {
  accounts,
  auditLogs,
  courses,
  enrollmentCycles,
  enrollments,
  lessonProgress,
  lessons,
  quizAttempts,
  sessions,
  users,
} from "@/db/schema";

import { PUBLIC_PROFILE_ROLES } from "./policy";
import type { AdminSubject } from "./policy";
import type {
  AccountSecurityRow,
  PublicUserRow,
  ResearchConsentRow,
  UserDetailRow,
  UserHistoryRow,
  UserListCountsRow,
  UserListItemRow,
  UserRow,
} from "./serializer";
import type { UserListFilter, UserListSort } from "./schema";

export type DbTx = Parameters<Parameters<Db["transaction"]>[0]>[0];

// The only columns this module ever reads. deletedAt/updatedAt are
// intentionally absent — they never even reach the serializers.
const userColumns = {
  id: users.id,
  name: users.name,
  email: users.email,
  emailVerified: users.emailVerified,
  image: users.image,
  phone: users.phone,
  role: users.role,
  status: users.status,
  lastLoginAt: users.lastLoginAt,
  createdAt: users.createdAt,
};

// Card S6-05: the consent pair is read only by its own two queries.
const researchConsentColumns = {
  researchConsent: users.researchConsent,
  researchConsentAt: users.researchConsentAt,
};

const notDeleted = isNull(users.deletedAt);

export async function findUserById(
  userId: string,
): Promise<UserRow | undefined> {
  const rows = await db
    .select(userColumns)
    .from(users)
    .where(and(eq(users.id, userId), notDeleted))
    .limit(1);
  return rows[0];
}

/** Public byline lookup: EDITOR+ only, enforced in the WHERE clause (the
 *  role list comes from policy.ts) — non-public users are simply not found.
 *  Selects exactly the three columns the public DTO serializes. */
export async function findPublicUserById(
  userId: string,
): Promise<PublicUserRow | undefined> {
  const rows = await db
    .select({ id: users.id, name: users.name, image: users.image })
    .from(users)
    .where(
      and(
        eq(users.id, userId),
        notDeleted,
        inArray(users.role, [...PUBLIC_PROFILE_ROLES]),
      ),
    )
    .limit(1);
  return rows[0];
}

/** Update the owner-editable fields. Returns undefined when the user does
 *  not exist or is soft-deleted (the WHERE clause carries the check). */
export async function updateUserProfile(
  userId: string,
  patch: { name: string; phone?: string | null },
): Promise<UserRow | undefined> {
  const rows = await db
    .update(users)
    .set({
      name: patch.name,
      ...(patch.phone === undefined ? {} : { phone: patch.phone }),
    })
    .where(and(eq(users.id, userId), notDeleted))
    .returning(userColumns);
  return rows[0];
}

/** Card S6-05: the session user's consent pair. Undefined when the user
 *  does not exist or is soft-deleted. */
export async function findResearchConsent(
  userId: string,
): Promise<ResearchConsentRow | undefined> {
  const rows = await db
    .select(researchConsentColumns)
    .from(users)
    .where(and(eq(users.id, userId), notDeleted))
    .limit(1);
  return rows[0];
}

/** Card S6-05: writes BOTH columns in one statement — the choice and the
 *  database clock — so the pair can never be half-updated. */
export async function updateResearchConsent(
  userId: string,
  granted: boolean,
): Promise<ResearchConsentRow | undefined> {
  const rows = await db
    .update(users)
    .set({ researchConsent: granted, researchConsentAt: sql`now()` })
    .where(and(eq(users.id, userId), notDeleted))
    .returning(researchConsentColumns);
  return rows[0];
}

/** Security summary for the /profil Keamanan section (card S5-05 §4.2).
 *  The accounts query reads providerId + whether a password is set —
 *  "password is not null" is computed in SQL, the hash itself is never
 *  selected. The session count is rows whose expiresAt is still ahead of
 *  the database clock (never a Date compared in JS — STATUS 19 Nov no. 3).
 *  No token/ipAddress/userAgent/accessToken column is ever read. */
export async function findAccountSecurity(
  userId: string,
): Promise<AccountSecurityRow> {
  const [accountRows, sessionRows] = await Promise.all([
    db
      .select({
        providerId: accounts.providerId,
        hasPassword: sql<boolean>`(${accounts.password} is not null)`,
      })
      .from(accounts)
      .where(eq(accounts.userId, userId)),
    db
      .select({ value: count() })
      .from(sessions)
      .where(
        and(eq(sessions.userId, userId), gt(sessions.expiresAt, sql`now()`)),
      ),
  ]);

  return {
    providers: accountRows,
    activeSessionCount: sessionRows[0]?.value ?? 0,
  };
}

// ------------------------------------------------ card S5-06 CMS users
//
// drizzle 0.45.3 drops the table name from a single-table SELECT
// (`select "id" from "users"`), so every correlated subquery below uses
// HAND aliases for its own tables (e, c, l, a, qa) and writes the outer
// table out by hand (`users.id`, `audit_logs.entity_id`) — a bare column
// name could silently bind to the inner table (STATUS 10 Nov no. 1).

/** Enrollments that count as "a course" for this user — the SAME filter
 *  as loadGradeCourses (PUBLISHED + has lessons), so the list's course
 *  count = the detail's course rows. "Ulangi kursus" (S5-07) never changes
 *  this number: the enrollment row stays, only its cycle moves on. */
const courseCountSql = sql<number>`(
  select count(*) from ${enrollments} as e
  inner join ${courses} as c on c.id = e.course_id
  where e.user_id = users.id and c.status = 'PUBLISHED'
    and exists (select 1 from ${lessons} as l where l.course_id = c.id)
)`.mapWith(Number);

/**
 * Courses whose VALID status ("nilai berlaku", S5-07 decision 5) is
 * COMPLETED/PASSED — the SQL twin of runningCycleHasResult +
 * effectiveCycleOf (attempt/serializer.ts), so the count equals the detail
 * rows that are not IN_PROGRESS (card S5-06b):
 * - cycle 1 (reset_count = 0) → enrollments.status;
 * - the running cycle holds a result (a scored lesson_progress of THIS user
 *   in the course, or a finished live Final attempt of the running cycle)
 *   → enrollments.status;
 * - otherwise the newest snapshot's status (cycle = reset_count), falling
 *   back to enrollments.status when it is missing (`?? enrollmentStatus`).
 */
const completedCountSql = sql<number>`(
  select count(*) from ${enrollments} as e
  inner join ${courses} as c on c.id = e.course_id
  where e.user_id = users.id and c.status = 'PUBLISHED'
    and exists (select 1 from ${lessons} as l where l.course_id = c.id)
    and (case
      when e.reset_count = 0
        or exists (
          select 1 from ${lessonProgress} as lp
          inner join ${lessons} as l2 on l2.id = lp.lesson_id
          where l2.course_id = c.id and lp.user_id = users.id
            and lp.quiz_attempted and lp.quiz_score_percent is not null
        )
        or exists (
          select 1 from ${quizAttempts} as qa
          where qa.user_id = users.id and qa.quiz_id = c.final_quiz_id
            and qa.reset_at is null and qa.status in ('SUBMITTED', 'EXPIRED')
            and qa.cycle = e.reset_count + 1
        )
      then e.status
      else coalesce((
        select ec.status from ${enrollmentCycles} as ec
        where ec.enrollment_id = e.id and ec.cycle = e.reset_count
      ), e.status)
    end) in ('COMPLETED', 'PASSED')
)`.mapWith(Number);

/** "Terakhir aktif" (decision 6): the later of the last sign-in and the
 *  user's latest enrollment activity; greatest() skips NULLs, so it is
 *  NULL only when both are. */
const lastActiveSql = sql`greatest(users.last_login_at, (
  select max(e.updated_at) from ${enrollments} as e where e.user_id = users.id
))`;

/** Password-ness is computed in SQL — the hash is never selected. */
const hasPasswordSql = sql<boolean>`exists (
  select 1 from ${accounts} as a
  where a.user_id = users.id and a.provider_id = 'credential' and a.password is not null
)`;

const hasGoogleSql = sql<boolean>`exists (
  select 1 from ${accounts} as a where a.user_id = users.id and a.provider_id = 'google'
)`;

const FILTER_SQL: Record<UserListFilter, SQL | undefined> = {
  semua: undefined,
  member: sql`${users.role} = 'MEMBER'`,
  staf: sql`${users.role} <> 'MEMBER'`,
  "belum-verifikasi": sql`${users.emailVerified} = false`,
  nonaktif: sql`${users.status} = 'SUSPENDED'`,
};

/** ILIKE '%q%' on name OR email with %, _ and \ taken literally. */
function searchSql(q: string): SQL | undefined {
  if (q === "") return undefined;
  const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
  return or(
    sql`${users.name} ilike ${pattern} escape '\\'`,
    sql`${users.email} ilike ${pattern} escape '\\'`,
  );
}

function listWhere(filter: UserListFilter, q: string): SQL | undefined {
  return and(notDeleted, FILTER_SQL[filter], searchSql(q));
}

/** The five tab counts + "mendaftar minggu ini" in ONE statement (DB
 *  clock). Unaffected by the search box (course-list pattern). */
export function userListCountsQuery() {
  return db
    .select({
      semua: sql<number>`count(*)`.mapWith(Number),
      member: sql<number>`count(*) filter (where ${users.role} = 'MEMBER')`.mapWith(Number),
      staf: sql<number>`count(*) filter (where ${users.role} <> 'MEMBER')`.mapWith(Number),
      belumVerifikasi: sql<number>`count(*) filter (where ${users.emailVerified} = false)`.mapWith(Number),
      nonaktif: sql<number>`count(*) filter (where ${users.status} = 'SUSPENDED')`.mapWith(Number),
      mingguIni: sql<number>`count(*) filter (where ${users.createdAt} >= now() - interval '7 days')`.mapWith(Number),
    })
    .from(users)
    .where(notDeleted);
}

export async function selectUserListCounts(): Promise<UserListCountsRow> {
  const rows = await userListCountsQuery();
  return rows[0]!;
}

export function userListTotalQuery(filter: UserListFilter, q: string) {
  return db
    .select({ value: sql<number>`count(*)`.mapWith(Number) })
    .from(users)
    .where(listWhere(filter, q));
}

export async function selectUserListTotal(
  filter: UserListFilter,
  q: string,
): Promise<number> {
  const rows = await userListTotalQuery(filter, q);
  return rows[0]?.value ?? 0;
}

export function userListItemsQuery(params: {
  filter: UserListFilter;
  q: string;
  sort: UserListSort;
  limit: number;
  offset: number;
}) {
  const order =
    params.sort === "aktif"
      ? [sql`${lastActiveSql} desc nulls last`, desc(users.createdAt), desc(users.id)]
      : [desc(users.createdAt), desc(users.id)];
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      status: users.status,
      emailVerified: users.emailVerified,
      hasPassword: hasPasswordSql,
      hasGoogle: hasGoogleSql,
      courseCount: courseCountSql,
      completedCount: completedCountSql,
      lastActiveAt: sql<Date | null>`${lastActiveSql}`.mapWith(users.lastLoginAt),
    })
    .from(users)
    .where(listWhere(params.filter, params.q))
    .orderBy(...order)
    .limit(params.limit)
    .offset(params.offset);
}

export async function selectUserListItems(params: {
  filter: UserListFilter;
  q: string;
  sort: UserListSort;
  limit: number;
  offset: number;
}): Promise<UserListItemRow[]> {
  return userListItemsQuery(params);
}

/** The detail page's head row; undefined = missing or soft-deleted. */
export async function selectUserDetailRow(
  userId: string,
): Promise<UserDetailRow | undefined> {
  const rows = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      emailVerified: users.emailVerified,
      role: users.role,
      status: users.status,
      createdAt: users.createdAt,
      hasPassword: hasPasswordSql,
      hasGoogle: hasGoogleSql,
      courseCount: courseCountSql,
      completedCount: completedCountSql,
      lastActiveAt: sql<Date | null>`${lastActiveSql}`.mapWith(users.lastLoginAt),
    })
    .from(users)
    .where(and(eq(users.id, userId), notDeleted))
    .limit(1);
  return rows[0];
}

/** Audit actions the detail page's "Riwayat admin" may show (decision 11). */
export const HISTORY_USER_ACTIONS = [
  "user.role_change",
  "user.suspend",
  "user.reactivate",
  "user.sessions_revoke",
] as const;

export const HISTORY_LIMIT = 20;

const historyActor = alias(users, "actor");

/**
 * "Riwayat admin" (decision 11): this user's `user.*` rows, plus A7's
 * `attempt.reset` rows whose attempt belongs to this user — matched
 * through quiz_attempts.user_id, never through before.userId. The join
 * brings a second `users` in as "actor", so every column is table-named.
 * The reason comes from after.reason (user.*) or after.resetReason
 * (attempt.reset); after.internalNote is never selected.
 */
export function userHistoryQuery(userId: string) {
  return db
    .select({
      action: auditLogs.action,
      actorName: historyActor.name,
      createdAt: auditLogs.createdAt,
      reason: sql<string | null>`case when ${auditLogs.action} = 'attempt.reset' then ${auditLogs.after} ->> 'resetReason' else ${auditLogs.after} ->> 'reason' end`,
      fromRole: sql<string | null>`${auditLogs.before} ->> 'role'`,
      toRole: sql<string | null>`${auditLogs.after} ->> 'role'`,
    })
    .from(auditLogs)
    .leftJoin(historyActor, eq(historyActor.id, auditLogs.actorId))
    .where(
      or(
        and(
          eq(auditLogs.entityType, "user"),
          eq(auditLogs.entityId, userId),
          inArray(auditLogs.action, [...HISTORY_USER_ACTIONS]),
        ),
        and(
          eq(auditLogs.action, "attempt.reset"),
          eq(auditLogs.entityType, "quiz_attempt"),
          sql`exists (select 1 from ${quizAttempts} as qa where qa.id::text = audit_logs.entity_id and qa.user_id = ${userId})`,
        ),
      ),
    )
    .orderBy(desc(auditLogs.createdAt), desc(auditLogs.id))
    .limit(HISTORY_LIMIT);
}

export async function selectUserHistory(
  userId: string,
): Promise<UserHistoryRow[]> {
  return userHistoryQuery(userId);
}

// ---------------------------------------------------- mutations (in tx)

/** Statement 1 of every mutation: lock actor AND target rows in id order,
 *  so two concurrent admin transactions always queue the same way. */
export function lockUsersQuery(executor: Db | DbTx, ids: string[]) {
  return executor
    .select({ id: users.id })
    .from(users)
    .where(inArray(users.id, ids))
    .orderBy(users.id)
    .for("update");
}

export async function lockUsers(tx: DbTx, ids: string[]): Promise<void> {
  await lockUsersQuery(tx, ids);
}

/** Re-read after the lock (separate statement, explicit columns, live
 *  rows only). */
export async function selectAdminSubject(
  tx: DbTx,
  userId: string,
): Promise<(AdminSubject & { emailVerified: boolean }) | undefined> {
  const rows = await tx
    .select({
      id: users.id,
      role: users.role,
      status: users.status,
      emailVerified: users.emailVerified,
    })
    .from(users)
    .where(and(eq(users.id, userId), notDeleted))
    .limit(1);
  return rows[0];
}

/** Sessions still alive by the DATABASE clock. */
export async function countLiveSessions(
  tx: DbTx,
  userId: string,
): Promise<number> {
  const rows = await tx
    .select({ value: count() })
    .from(sessions)
    .where(and(eq(sessions.userId, userId), gt(sessions.expiresAt, sql`now()`)));
  return rows[0]?.value ?? 0;
}

export async function updateUserRole(
  tx: DbTx,
  userId: string,
  role: AdminSubject["role"],
): Promise<void> {
  await tx.update(users).set({ role }).where(eq(users.id, userId));
}

export async function updateUserStatus(
  tx: DbTx,
  userId: string,
  status: "ACTIVE" | "SUSPENDED",
): Promise<void> {
  await tx.update(users).set({ status }).where(eq(users.id, userId));
}

/** Every session of THIS user (expired ones too) — always scoped. */
export async function deleteUserSessions(
  tx: DbTx,
  userId: string,
): Promise<void> {
  await tx.delete(sessions).where(eq(sessions.userId, userId));
}

export async function insertUserAudit(
  tx: DbTx,
  row: {
    actorId: string;
    action: (typeof HISTORY_USER_ACTIONS)[number];
    targetId: string;
    before: Record<string, unknown>;
    after: Record<string, unknown>;
  },
): Promise<void> {
  await tx.insert(auditLogs).values({
    actorId: row.actorId,
    action: row.action,
    entityType: "user",
    entityId: row.targetId,
    before: row.before,
    after: row.after,
    ip: null,
  });
}
