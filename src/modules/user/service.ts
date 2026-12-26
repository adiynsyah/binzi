// The ONLY public door of the user module (A-08). Routes, server actions,
// and other modules import functions — and DTO types via `import type` —
// from here; never queries.ts (ESLint-enforced), serializer.ts, or policy.ts.
//
// Canonical guard order (see src/modules/README.md):
// - Role-gated endpoints (e.g. listUsersForCms): check the role FIRST, then
//   parse input — unauthorized callers must not learn the input contract.
// - Ownership-based endpoints: parse input first (the target id is needed),
//   then the ownership policy, then the query.
// Raw rows never cross this boundary; every return value is a JSON-safe DTO.
import { db } from "@/db";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { CMS_TABLE_PAGE_SIZE, pageWindow } from "@/lib/pagination";
import { roleAtLeast, type SessionUser } from "@/lib/rbac";

import type { Actor, AdminSubject } from "./policy";
import {
  adminCapabilities,
  adminLock,
  assertSelf,
  assertSelfOrAdmin,
} from "./policy";
import * as userQueries from "./queries";
import type { DbTx } from "./queries";
import {
  USER_ID_PATTERN,
  USER_ROLE_LABELS,
  changeRoleInput,
  getUserInput,
  listUsersQuery,
  researchConsentInput,
  setStatusInput,
  updateNameInput,
  updateProfileInput,
  userIdInput,
} from "./schema";
import type {
  AccountSecurityDTO,
  PublicUserDTO,
  ResearchConsentDTO,
  UserCapabilitiesDTO,
  UserDetailDTO,
  UserHistoryEntryDTO,
  UserListItemDTO,
  UserListPageDTO,
  UserPrivateDTO,
} from "./serializer";
import {
  toAccountSecurityDTO,
  toPublicUserDTO,
  toResearchConsentDTO,
  toUserDetailDTO,
  toUserListItemDTO,
  toUserPrivateDTO,
} from "./serializer";

// DTO types for consumers: import these from service, not from serializer.
export type {
  AccountSecurityDTO,
  PublicUserDTO,
  ResearchConsentDTO,
  UserCapabilitiesDTO,
  UserDetailDTO,
  UserHistoryEntryDTO,
  UserListItemDTO,
  UserListPageDTO,
  UserPrivateDTO,
};

/** Owner's own profile, or any profile for ADMIN+. Everyone else gets 404. */
export async function getUserProfile(
  actor: Actor,
  input: unknown,
): Promise<UserPrivateDTO> {
  const { userId } = getUserInput.parse(input);
  assertSelfOrAdmin(actor, userId);

  const row = await userQueries.findUserById(userId);
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toUserPrivateDTO(row);
}

/** Owner-only profile edit (name/phone). Admin editing others is out of
 *  scope here and belongs to a future admin-management card. */
export async function updateUserProfile(
  actor: Actor,
  input: unknown,
): Promise<UserPrivateDTO> {
  const parsed = updateProfileInput.parse(input);
  assertSelf(actor, parsed.userId);

  const row = await userQueries.updateUserProfile(parsed.userId, {
    name: parsed.name,
    phone: parsed.phone,
  });
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toUserPrivateDTO(row);
}

/** The /profil name form (card S5-05): parses { name } ONLY — there is no
 *  userId in the payload, the write always targets the session user — and
 *  reuses the same notDeleted-guarded query as updateUserProfile, so an
 *  omitted phone is left untouched. Missing/soft-deleted user → 404. */
export async function updateMyName(
  actor: Actor,
  input: unknown,
): Promise<UserPrivateDTO> {
  const { name } = updateNameInput.parse(input);

  const row = await userQueries.updateUserProfile(actor.id, { name });
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toUserPrivateDTO(row);
}

/** Card S6-05: the session user's research-consent choice. Owner-only by
 *  construction (the actor IS the subject). Missing/soft-deleted → 404. */
export async function getMyResearchConsent(
  actor: Actor,
): Promise<ResearchConsentDTO> {
  const row = await userQueries.findResearchConsent(actor.id);
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toResearchConsentDTO(row);
}

/** Card S6-05: PUT /api/user/research-consent — parses { granted } ONLY
 *  and writes the choice + the database clock to the SESSION user in one
 *  statement. Missing/soft-deleted → 404. */
export async function setMyResearchConsent(
  actor: Actor,
  input: unknown,
): Promise<ResearchConsentDTO> {
  const { granted } = researchConsentInput.parse(input);

  const row = await userQueries.updateResearchConsent(actor.id, granted);
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toResearchConsentDTO(row);
}

/** The /profil Keamanan summary (card S5-05): password set?, Google
 *  linked?, how many sessions are alive right now (this device included).
 *  Owner-only by construction — the actor IS the subject. */
export async function getAccountSecurity(
  actor: Actor,
): Promise<AccountSecurityDTO> {
  const row = await userQueries.findAccountSecurity(actor.id);
  return toAccountSecurityDTO(row);
}

/** Public byline/reviewer data — no actor required. The EDITOR+ role gate
 *  lives in the query's WHERE clause (PUBLIC_PROFILE_ROLES), so non-public
 *  users are simply not found (404). Other modules (e.g. article) consume
 *  this via service.ts. */
export async function getPublicUserProfile(
  input: unknown,
): Promise<PublicUserDTO> {
  const { userId } = getUserInput.parse(input);

  const row = await userQueries.findPublicUserById(userId);
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");
  return toPublicUserDTO(row);
}

// ------------------------------------------------ card S5-06 CMS users

/** ADMIN+ or 403 — always BEFORE any input is parsed. */
function assertAdminActor(actor: SessionUser): void {
  if (!roleAtLeast(actor.role, "ADMIN")) {
    throw new ForbiddenError("Aksi ini memerlukan peran admin");
  }
}

/**
 * /cms/pengguna (25a): tab counts, the filtered + searched total, and one
 * page of rows. The URL is the contract: every unknown value falls back
 * to its default; a page past the end shows the last page.
 */
export async function listUsersForCms(
  actor: SessionUser,
  rawQuery: unknown,
): Promise<UserListPageDTO> {
  assertAdminActor(actor);
  const query = listUsersQuery.parse(rawQuery ?? {});

  const [counts, total] = await Promise.all([
    userQueries.selectUserListCounts(),
    userQueries.selectUserListTotal(query.saring, query.q),
  ]);
  const { page, totalPages, offset } = pageWindow(
    total,
    query.halaman,
    CMS_TABLE_PAGE_SIZE,
  );
  const rows = await userQueries.selectUserListItems({
    filter: query.saring,
    q: query.q,
    sort: query.urut,
    limit: CMS_TABLE_PAGE_SIZE,
    offset,
  });
  return {
    counts: { ...counts },
    total,
    page,
    pageSize: CMS_TABLE_PAGE_SIZE,
    totalPages,
    items: rows.map(toUserListItemDTO),
  };
}

/**
 * /cms/pengguna/[id] (25b): the head, the account box, the capabilities
 * the buttons follow, and "Riwayat admin". Missing or soft-deleted →
 * NotFoundError. Progress & grades come from the attempt service.
 */
export async function getUserForCms(
  actor: SessionUser,
  input: unknown,
): Promise<UserDetailDTO> {
  assertAdminActor(actor);
  const { userId } = userIdInput.parse(input);

  const row = await userQueries.selectUserDetailRow(userId);
  if (!row) throw new NotFoundError("Pengguna tidak ditemukan");

  const [security, history] = await Promise.all([
    userQueries.findAccountSecurity(userId),
    userQueries.selectUserHistory(userId),
  ]);
  const capabilities = adminCapabilities(
    { id: actor.id, role: actor.role, status: actor.status },
    {
      id: row.id,
      role: row.role,
      status: row.status,
      liveSessionCount: security.activeSessionCount,
    },
  );
  return toUserDetailDTO({
    row,
    activeSessionCount: security.activeSessionCount,
    isSelf: row.id === actor.id,
    capabilities,
    history,
  });
}

// ------------------------------------------------ S5-06 mutations

const SELF_MESSAGE = "Tindakan ini tidak bisa dilakukan pada akun Anda sendiri.";
const RANK_MESSAGE = "Akun Admin dan Super admin hanya bisa ditindak Super admin.";

/** Role gate shared by the pre-parse check and the in-transaction re-read. */
function forbiddenFor(minRole: "ADMIN" | "SUPER_ADMIN"): ForbiddenError {
  return new ForbiddenError(
    minRole === "SUPER_ADMIN"
      ? "Aksi ini memerlukan peran super admin"
      : "Aksi ini memerlukan peran admin",
  );
}

type MutationContext = {
  actor: AdminSubject;
  target: AdminSubject & { emailVerified: boolean };
  /** Sessions alive (expires_at > now(), DB clock) right after the lock. */
  liveSessions: number;
};

/**
 * The shared head of every admin mutation (card S5-06 §4), all through
 * `tx` in ONE transaction:
 *   1. lock actor + target rows (`for update`, id order);
 *   2. re-read the actor (separate statement): missing / not ACTIVE /
 *      below the action's role → 403 — the argument's role is never
 *      trusted (two SUPER_ADMINs demoting each other: the second waits on
 *      the lock, re-reads itself demoted, and stops here);
 *   3. re-read the target: missing or soft-deleted → 404;
 *   4. count the target's live sessions;
 *   5. adminLock: self → 409 (always before rank), out of reach → 403.
 * Then `write` runs inside the same transaction.
 */
async function withAdminMutation<T>(
  actor: SessionUser,
  userId: string,
  minRole: "ADMIN" | "SUPER_ADMIN",
  write: (tx: DbTx, context: MutationContext) => Promise<T>,
): Promise<T> {
  if (!USER_ID_PATTERN.test(userId)) {
    throw new NotFoundError("Pengguna tidak ditemukan");
  }
  return db.transaction(async (tx) => {
    await userQueries.lockUsers(tx, [actor.id, userId]);
    const actorRow = await userQueries.selectAdminSubject(tx, actor.id);
    if (
      !actorRow ||
      actorRow.status !== "ACTIVE" ||
      !roleAtLeast(actorRow.role, minRole)
    ) {
      throw forbiddenFor(minRole);
    }
    const target = await userQueries.selectAdminSubject(tx, userId);
    if (!target) throw new NotFoundError("Pengguna tidak ditemukan");
    const liveSessions = await userQueries.countLiveSessions(tx, userId);

    const lock = adminLock(actorRow, target);
    if (lock === "SELF") throw new ConflictError(SELF_MESSAGE);
    if (lock === "RANK") throw new ForbiddenError(RANK_MESSAGE);

    return write(tx, { actor: actorRow, target, liveSessions });
  });
}

/**
 * Change a user's role — SUPER_ADMIN only (decision 2), checked BEFORE the
 * body is parsed. Same role → 409; a staff role for an unverified email →
 * 409 (decision 13; down to Member is always allowed). Every session of
 * the target is deleted in the same transaction (decision 4): the next
 * sign-in gets the new role's window through the A-09 hook.
 */
export async function changeUserRole(
  actor: SessionUser,
  userId: string,
  input: unknown,
): Promise<{ role: AdminSubject["role"] }> {
  if (!roleAtLeast(actor.role, "SUPER_ADMIN")) throw forbiddenFor("SUPER_ADMIN");
  const { role, reason } = changeRoleInput.parse(input);

  return withAdminMutation(actor, userId, "SUPER_ADMIN", async (tx, context) => {
    const { target } = context;
    if (target.role === role) {
      throw new ConflictError(
        `Pengguna ini sudah berperan ${USER_ROLE_LABELS[role]}.`,
      );
    }
    if (role !== "MEMBER" && !target.emailVerified) {
      throw new ConflictError("Email pengguna ini belum terverifikasi.");
    }
    await userQueries.updateUserRole(tx, target.id, role);
    await userQueries.deleteUserSessions(tx, target.id);
    await userQueries.insertUserAudit(tx, {
      actorId: context.actor.id,
      action: "user.role_change",
      targetId: target.id,
      before: { role: target.role },
      after: { role, reason, revokedSessions: context.liveSessions },
    });
    return { role };
  });
}

/**
 * Deactivate (SUSPENDED, only from ACTIVE) or reactivate (ACTIVE, only
 * from SUSPENDED) — ADMIN+ within the rank rule. Deactivating deletes
 * every session of the target; reactivating creates none.
 */
export async function setUserStatus(
  actor: SessionUser,
  userId: string,
  input: unknown,
): Promise<{ status: "ACTIVE" | "SUSPENDED" }> {
  if (!roleAtLeast(actor.role, "ADMIN")) throw forbiddenFor("ADMIN");
  const { status, reason } = setStatusInput.parse(input);

  return withAdminMutation(actor, userId, "ADMIN", async (tx, context) => {
    const { target } = context;
    if (status === "SUSPENDED" && target.status !== "ACTIVE") {
      throw new ConflictError(
        target.status === "SUSPENDED"
          ? "Akun ini sudah nonaktif."
          : "Status akun ini tidak bisa diubah.",
      );
    }
    if (status === "ACTIVE" && target.status !== "SUSPENDED") {
      throw new ConflictError(
        target.status === "ACTIVE"
          ? "Akun ini sudah aktif."
          : "Status akun ini tidak bisa diubah.",
      );
    }
    await userQueries.updateUserStatus(tx, target.id, status);
    let revokedSessions = 0;
    if (status === "SUSPENDED") {
      await userQueries.deleteUserSessions(tx, target.id);
      revokedSessions = context.liveSessions;
    }
    await userQueries.insertUserAudit(tx, {
      actorId: context.actor.id,
      action: status === "SUSPENDED" ? "user.suspend" : "user.reactivate",
      targetId: target.id,
      before: { status: target.status },
      after: { status, reason, revokedSessions },
    });
    return { status };
  });
}

/**
 * "Keluarkan dari semua perangkat" — ADMIN+ within the rank rule. Deletes
 * EVERY session row of the target; `revoked` (and the audit) count the
 * LIVE ones that ended (owner addition 3). Zero sessions is still 200 and
 * still audited.
 */
export async function revokeUserSessions(
  actor: SessionUser,
  userId: string,
): Promise<{ revoked: number }> {
  if (!roleAtLeast(actor.role, "ADMIN")) throw forbiddenFor("ADMIN");

  return withAdminMutation(actor, userId, "ADMIN", async (tx, context) => {
    await userQueries.deleteUserSessions(tx, context.target.id);
    await userQueries.insertUserAudit(tx, {
      actorId: context.actor.id,
      action: "user.sessions_revoke",
      targetId: context.target.id,
      before: { activeSessions: context.liveSessions },
      after: { activeSessions: 0 },
    });
    return { revoked: context.liveSessions };
  });
}
