// Integration tests for the CMS user management (card S5-06) over PGlite —
// the profile/recovery harness: committed Drizzle migrations on a fresh
// in-memory database, direct row inserts, the real services.
//
// The database is shared by every test in this file (STATUS 22 Nov no. 1):
// each test makes its OWN actors and rows under a unique token and scopes
// list assertions through the search box (q = token); global numbers
// (tab counts) are asserted as deltas. Data satisfies every condition
// except the one under test (STATUS 14 Nov no. 6); per-parent counts use
// two parents with data in one test (22 Nov no. 2); order tie-breakers use
// ≥ 4 tied rows whose ids/created_at disagree with insert order (21 Nov
// no. 3, 28 Nov no. 2).
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { and, eq, inArray } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { ZodError } from "zod";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import {
  accounts,
  auditLogs,
  courses,
  enrollments,
  lessons,
  questionOptions,
  questions,
  quizzes,
  sessions,
  users,
} from "@/db/schema";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { createAuthInstance } from "@/modules/auth/better-auth";
import { createMailCallbacks } from "@/modules/auth/email-senders";
import { createCourse } from "@/modules/course/service";
import { createLesson } from "@/modules/lesson/service";
import { enrollInCourse, resetCourse } from "@/modules/progress/service";

const dbHolder = vi.hoisted(() => ({ current: undefined as unknown }));

vi.mock("server-only", () => ({}));
vi.mock("@/db", () => ({
  db: new Proxy(
    {},
    {
      get(_target, prop) {
        const target = dbHolder.current as
          | Record<string | symbol, unknown>
          | undefined;
        if (!target) {
          throw new Error("@/db mock used before the PGlite instance was installed");
        }
        const value = Reflect.get(target, prop, target);
        return typeof value === "function"
          ? (value as (...args: unknown[]) => unknown).bind(target)
          : value;
      },
    },
  ),
}));

import {
  getLearnerRecordForStaff,
  saveQuizAnswer,
  startFinalQuiz,
  startLessonQuiz,
  submitQuizAttempt,
} from "@/modules/attempt/service";
import {
  createAttemptReport,
  decideAttemptReport,
  resetAttemptManually,
} from "@/modules/recovery/service";

import {
  changeUserRole,
  getUserForCms,
  listUsersForCms,
  revokeUserSessions,
  setUserStatus,
} from "./service";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let pglite: PGlite;
let db: Db;

type Role = "MEMBER" | "EDITOR" | "ADMIN" | "SUPER_ADMIN";
type Actor = { id: string; role: Role; status: "ACTIVE" };

const DAY_MS = 24 * 60 * 60 * 1000;
const HOUR_MS = 60 * 60 * 1000;
const daysAgo = (days: number) => new Date(Date.now() - days * DAY_MS);
const hoursAgo = (hours: number) => new Date(Date.now() - hours * HOUR_MS);

// An author for directly inserted courses (FK created_by/updated_by).
const AUTHOR_ID = "u-ua-author";

beforeAll(async () => {
  pglite = new PGlite();
  const pgliteDb = drizzle(pglite, { schema });
  await migrate(pgliteDb, {
    migrationsFolder: fileURLToPath(new URL("../../db/migrations", import.meta.url)),
  });
  db = pgliteDb as unknown as Db;
  dbHolder.current = pgliteDb;
  await db.insert(users).values({
    id: AUTHOR_ID,
    name: "Penulis Netral",
    email: "ua-author@example.com",
    emailVerified: true,
    role: "EDITOR",
    createdAt: daysAgo(400),
  });
});

afterAll(async () => {
  await pglite.close();
});

// --- builders --------------------------------------------------------------

let counter = 0;
function token(prefix: string): string {
  counter += 1;
  return `${prefix}${counter}x`;
}

type UserSeed = {
  id?: string;
  name?: string;
  email?: string;
  role?: Role;
  status?: "ACTIVE" | "SUSPENDED" | "DELETED";
  emailVerified?: boolean;
  createdAt?: Date;
  lastLoginAt?: Date | null;
  deletedAt?: Date | null;
  phone?: string | null;
};

/** One users row; every field defaults to a "plain verified member". */
async function addUser(tk: string, suffix: string, seed: UserSeed = {}) {
  const id = seed.id ?? `u-${tk}-${suffix}`;
  await db.insert(users).values({
    id,
    name: seed.name ?? `Netral ${tk} ${suffix}`,
    email: seed.email ?? `${tk}-${suffix}@example.com`.toLowerCase(),
    role: seed.role ?? "MEMBER",
    status: seed.status ?? "ACTIVE",
    emailVerified: seed.emailVerified ?? true,
    createdAt: seed.createdAt ?? daysAgo(30),
    lastLoginAt: seed.lastLoginAt ?? null,
    deletedAt: seed.deletedAt ?? null,
    phone: seed.phone ?? null,
  });
  return id;
}

async function newActor(tk: string, role: Role): Promise<Actor> {
  const id = await addUser(tk, `actor-${role.toLowerCase()}`, { role });
  return { id, role, status: "ACTIVE" };
}

/** A course row inserted directly (no services) — status + lessons as asked. */
async function addCourse(
  tk: string,
  suffix: string,
  status: "PUBLISHED" | "ARCHIVED" | "DRAFT",
  lessonCount: number,
): Promise<string> {
  const [row] = await db
    .insert(courses)
    .values({
      title: `Kursus ${tk} ${suffix}`,
      slug: `kursus-${tk}-${suffix}`.toLowerCase(),
      level: "BEGINNER",
      status,
      createdBy: AUTHOR_ID,
      updatedBy: AUTHOR_ID,
    })
    .returning({ id: courses.id });
  for (let index = 0; index < lessonCount; index += 1) {
    await db.insert(lessons).values({
      courseId: row!.id,
      title: `Materi ${index + 1}`,
      slug: `materi-${index + 1}`,
      orderIndex: index + 1,
      content: { type: "doc", content: [] },
    });
  }
  return row!.id;
}

async function enroll(
  userId: string,
  courseId: string,
  status: "IN_PROGRESS" | "COMPLETED" | "PASSED" = "IN_PROGRESS",
  updatedAt: Date = daysAgo(20),
) {
  await db.insert(enrollments).values({ userId, courseId, status, updatedAt });
}

let accountSeq = 0;
async function addAccount(userId: string, providerId: string, password: string | null) {
  accountSeq += 1;
  await db.insert(accounts).values({
    id: `acc-ua-${accountSeq}`,
    userId,
    providerId,
    accountId: `${providerId}-${userId}`,
    ...(password === null ? {} : { password }),
  });
}

let sessionSeq = 0;
async function addSession(userId: string, expiresAt: Date = new Date(Date.now() + DAY_MS)) {
  sessionSeq += 1;
  const id = `sess-ua-${sessionSeq}`;
  await db.insert(sessions).values({ id, userId, token: `tok-ua-${sessionSeq}`, expiresAt });
  return id;
}

async function list(actor: Actor, query: Record<string, unknown>) {
  return listUsersForCms(actor, query);
}

const idsOf = (page: Awaited<ReturnType<typeof listUsersForCms>>) =>
  page.items.map((item) => item.id);

// --- daftar ---------------------------------------------------------------

describe("listUsersForCms — role first", () => {
  it("MEMBER/EDITOR → 403 even with a garbage query; ADMIN/SUPER_ADMIN pass", async () => {
    const tk = token("rl");
    for (const role of ["MEMBER", "EDITOR"] as const) {
      const actor = await newActor(tk, role);
      await expect(list(actor, { halaman: { evil: true } })).rejects.toBeInstanceOf(
        ForbiddenError,
      );
    }
    for (const role of ["ADMIN", "SUPER_ADMIN"] as const) {
      const actor = await newActor(tk, role);
      await expect(list(actor, {})).resolves.toMatchObject({ page: 1 });
    }
  });
});

describe("listUsersForCms — saringan", () => {
  it("each filter returns only its rows (search scoped by token)", async () => {
    const tk = token("flt");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const member = await addUser(tk, "member");
    const editor = await addUser(tk, "editor", { role: "EDITOR" });
    const superAdmin = await addUser(tk, "super", { role: "SUPER_ADMIN" });
    const unverified = await addUser(tk, "unverified", { emailVerified: false });
    const suspended = await addUser(tk, "suspended", { status: "SUSPENDED" });
    await addUser(tk, "deleted", { deletedAt: daysAgo(1), status: "DELETED" });

    const expectations: Record<string, string[]> = {
      semua: [member, editor, superAdmin, unverified, suspended],
      member: [member, unverified, suspended],
      staf: [editor, superAdmin],
      "belum-verifikasi": [unverified],
      nonaktif: [suspended],
    };
    for (const [saring, expected] of Object.entries(expectations)) {
      const page = await list(admin, { q: `${tk}-`, saring });
      expect(idsOf(page).sort(), saring).toEqual([...expected].sort());
      expect(page.total, saring).toBe(expected.length);
    }
  });

  it("counts: two rows per category, deleted never counted, mingguIni by DB clock (8 vs 6 days)", async () => {
    const tk = token("cnt");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const before = (await list(admin, {})).counts;

    for (const n of [1, 2]) {
      await addUser(tk, `m${n}`);
      await addUser(tk, `e${n}`, { role: "EDITOR" });
      await addUser(tk, `u${n}`, { emailVerified: false });
      await addUser(tk, `s${n}`, { status: "SUSPENDED" });
      // Deleted rows fit EVERY category (staf, unverified, suspended,
      // created now) — they must still count nowhere.
      await addUser(tk, `d${n}`, {
        role: "EDITOR",
        emailVerified: false,
        status: "SUSPENDED",
        createdAt: new Date(),
        deletedAt: new Date(),
      });
    }
    await addUser(tk, "old8", { createdAt: daysAgo(8) });
    await addUser(tk, "new6", { createdAt: daysAgo(6) });

    const after = (await list(admin, { q: "tidak-mempengaruhi-counts" })).counts;
    expect({
      semua: after.semua - before.semua,
      member: after.member - before.member,
      staf: after.staf - before.staf,
      belumVerifikasi: after.belumVerifikasi - before.belumVerifikasi,
      nonaktif: after.nonaktif - before.nonaktif,
      mingguIni: after.mingguIni - before.mingguIni,
    }).toEqual({
      semua: 10,
      member: 8,
      staf: 2,
      belumVerifikasi: 2,
      nonaktif: 2,
      mingguIni: 1,
    });
  });
});

describe("listUsersForCms — pencarian", () => {
  it("matches part of the name or the email, case-insensitively", async () => {
    const tk = token("src");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const byName = await addUser(tk, "n", { name: `Sinta ${tk}Kurniawati` });
    const byEmail = await addUser(tk, "e", { name: "Nama Lain", email: `${tk}surel@example.com` });
    await addUser(tk, "other", { name: "Tidak Cocok", email: "lain-sama-sekali@example.com" });

    expect(idsOf(await list(admin, { q: `${tk}kurnia` }))).toEqual([byName]);
    expect(idsOf(await list(admin, { q: `${tk}KURNIA`.toUpperCase() }))).toEqual([byName]);
    expect(idsOf(await list(admin, { q: `${tk}surel@ex` }))).toEqual([byEmail]);
    const none = await list(admin, { q: `${tk}tidakada` });
    expect(none.items).toEqual([]);
    expect(none.total).toBe(0);
  });

  it("treats % and _ literally (a_b vs axb, 100% vs 100x)", async () => {
    const tk = token("esc");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const underscore = await addUser(tk, "us", { name: `Q${tk}a_bQ` });
    await addUser(tk, "ux", { name: `Q${tk}axbQ` });
    const percent = await addUser(tk, "pc", { name: `Q${tk}100%Q` });
    await addUser(tk, "px", { name: `Q${tk}100xQ` });
    const backslash = await addUser(tk, "bs", { name: `Q${tk}c\\dQ` });
    await addUser(tk, "bx", { name: `Q${tk}cdQ` });

    expect(idsOf(await list(admin, { q: `${tk}a_b` }))).toEqual([underscore]);
    expect(idsOf(await list(admin, { q: `${tk}100%` }))).toEqual([percent]);
    expect(idsOf(await list(admin, { q: `${tk}c\\d` }))).toEqual([backslash]);
  });

  it("soft-deleted accounts never appear, even when they match", async () => {
    const tk = token("del");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    await addUser(tk, "gone", { deletedAt: daysAgo(1), status: "DELETED" });
    const page = await list(admin, { q: tk, saring: "semua" });
    expect(idsOf(page)).toEqual([admin.id]);
  });
});

describe("listUsersForCms — kursus & metode masuk", () => {
  it("courseCount/completedCount per user: PUBLISHED with lessons only (two users)", async () => {
    const tk = token("crs");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const published1 = await addCourse(tk, "p1", "PUBLISHED", 2);
    const published2 = await addCourse(tk, "p2", "PUBLISHED", 1);
    const archived = await addCourse(tk, "ar", "ARCHIVED", 1);
    const noLessons = await addCourse(tk, "p0", "PUBLISHED", 0);

    const x = await addUser(tk, "x");
    await enroll(x, published1, "IN_PROGRESS");
    await enroll(x, published2, "PASSED");
    await enroll(x, archived, "COMPLETED");
    await enroll(x, noLessons, "COMPLETED");
    const y = await addUser(tk, "y");
    await enroll(y, published1, "COMPLETED");
    await enroll(y, archived, "IN_PROGRESS");
    const z = await addUser(tk, "z");

    const page = await list(admin, { q: `${tk}-` });
    const byId = new Map(page.items.map((item) => [item.id, item]));
    expect([byId.get(x)?.courseCount, byId.get(x)?.completedCount]).toEqual([2, 1]);
    expect([byId.get(y)?.courseCount, byId.get(y)?.completedCount]).toEqual([1, 1]);
    expect([byId.get(z)?.courseCount, byId.get(z)?.completedCount]).toEqual([0, 0]);

    // Detail = list (one source).
    const detail = await getUserForCms(admin, { userId: x });
    expect([detail.courseCount, detail.completedCount]).toEqual([2, 1]);
  });

  it("loginMethods: email only, Google only (credential row without password), both", async () => {
    const tk = token("lgn");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const emailOnly = await addUser(tk, "email");
    await addAccount(emailOnly, "credential", "not-a-real-hash");
    const googleOnly = await addUser(tk, "google");
    await addAccount(googleOnly, "credential", null);
    await addAccount(googleOnly, "google", null);
    const both = await addUser(tk, "both");
    await addAccount(both, "credential", "not-a-real-hash");
    await addAccount(both, "google", null);

    const page = await list(admin, { q: `${tk}-` });
    const methods = new Map(page.items.map((item) => [item.id, item.loginMethods]));
    expect(methods.get(emailOnly)).toEqual({ password: true, google: false });
    expect(methods.get(googleOnly)).toEqual({ password: false, google: true });
    expect(methods.get(both)).toEqual({ password: true, google: true });
  });
});

describe("listUsersForCms — urutan", () => {
  it("aktif: the later of login and enrollment activity, nulls last, ties by created_at desc then id desc", async () => {
    const tk = token("ord");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const course = await addCourse(tk, "c", "PUBLISHED", 1);

    // Inserted in an order that matches NEITHER the expected order nor id order.
    const tieB = await addUser(tk, "tie", { id: `u-${tk}-aa-tie`, createdAt: daysAgo(1) });
    const loginOnly = await addUser(tk, "login", { id: `u-${tk}-mm-login`, lastLoginAt: daysAgo(2) });
    const tieOld = await addUser(tk, "old", { id: `u-${tk}-zz-old`, createdAt: daysAgo(3) });
    const enrollOnly = await addUser(tk, "enrol", { id: `u-${tk}-bb-enrol` });
    await enroll(enrollOnly, course, "IN_PROGRESS", daysAgo(1));
    const enrollWins = await addUser(tk, "ew", { id: `u-${tk}-cc-ew`, lastLoginAt: daysAgo(5) });
    await enroll(enrollWins, course, "IN_PROGRESS", hoursAgo(3));
    const tieA = await addUser(tk, "tia", { id: `u-${tk}-yy-tia`, createdAt: daysAgo(1) });
    const loginWins = await addUser(tk, "lw", { id: `u-${tk}-dd-lw`, lastLoginAt: hoursAgo(1) });
    await enroll(loginWins, course, "IN_PROGRESS", daysAgo(10));
    const tieNew = await addUser(tk, "new", { id: `u-${tk}-kk-new`, createdAt: hoursAgo(2) });
    // Same created_at for tieA/tieB → the id decides.
    const sameInstant = daysAgo(1);
    await db.update(users).set({ createdAt: sameInstant }).where(inArray(users.id, [tieA, tieB]));

    const page = await list(admin, { q: `${tk}-`, urut: "aktif" });
    const ours = idsOf(page).filter((id) => id.startsWith(`u-${tk}-`));
    expect(ours).toEqual([loginWins, enrollWins, enrollOnly, loginOnly, tieNew, tieA, tieB, tieOld]);
  });

  it("daftar: created_at desc, then id desc", async () => {
    const tk = token("reg");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const same = daysAgo(4);
    const b = await addUser(tk, "b", { id: `u-${tk}-bb`, createdAt: same, lastLoginAt: hoursAgo(1) });
    const newest = await addUser(tk, "n", { id: `u-${tk}-aa`, createdAt: daysAgo(1) });
    const d = await addUser(tk, "d", { id: `u-${tk}-dd`, createdAt: same });
    const oldest = await addUser(tk, "o", { id: `u-${tk}-zz`, createdAt: daysAgo(9), lastLoginAt: hoursAgo(2) });
    const c = await addUser(tk, "c", { id: `u-${tk}-cc`, createdAt: same });

    const page = await list(admin, { q: `${tk}-`, urut: "daftar" });
    const ours = idsOf(page).filter((id) => id.startsWith(`u-${tk}-`));
    expect(ours).toEqual([newest, d, c, b, oldest]);
  });
});

describe("listUsersForCms — paginasi", () => {
  it("26 rows: page 2 holds 1; halaman=99 → last page; 0 rows → page 1, offset 0", async () => {
    const tk = token("pag");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    for (let index = 0; index < 26; index += 1) {
      await addUser(tk, `p${String(index).padStart(2, "0")}`);
    }
    const first = await list(admin, { q: `${tk}-p`, urut: "daftar" });
    expect([first.total, first.totalPages, first.page, first.pageSize, first.items.length]).toEqual([
      26, 2, 1, 25, 25,
    ]);
    const second = await list(admin, { q: `${tk}-p`, urut: "daftar", halaman: "2" });
    expect([second.page, second.items.length]).toEqual([2, 1]);
    expect(new Set([...idsOf(first), ...idsOf(second)]).size).toBe(26);
    const past = await list(admin, { q: `${tk}-p`, urut: "daftar", halaman: "99" });
    expect([past.page, past.totalPages, idsOf(past)]).toEqual([2, 2, idsOf(second)]);

    const empty = await list(admin, { q: `${tk}-tidakada`, halaman: "5" });
    expect([empty.total, empty.totalPages, empty.page, empty.items]).toEqual([0, 1, 1, []]);
  });

  it("broken or unknown parameters fall back to defaults without an error", async () => {
    const tk = token("bad");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const page = await list(admin, {
      q: ["satu", "dua"],
      saring: "<script>",
      urut: "nama",
      halaman: "-1",
      lain: "x",
    });
    expect(page.page).toBe(1);
  });
});

// --- detail ---------------------------------------------------------------

describe("getUserForCms", () => {
  it("unknown id / soft-deleted → NotFoundError; bad id shape → ZodError; MEMBER/EDITOR → 403", async () => {
    const tk = token("nf");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const deleted = await addUser(tk, "gone", { deletedAt: daysAgo(1), status: "DELETED" });
    await expect(getUserForCms(admin, { userId: "tidak-ada" })).rejects.toBeInstanceOf(NotFoundError);
    await expect(getUserForCms(admin, { userId: deleted })).rejects.toBeInstanceOf(NotFoundError);
    await expect(getUserForCms(admin, { userId: "a/b" })).rejects.toBeInstanceOf(ZodError);
    for (const role of ["MEMBER", "EDITOR"] as const) {
      const actor = await newActor(tk, role);
      await expect(getUserForCms(actor, { userId: deleted })).rejects.toBeInstanceOf(ForbiddenError);
    }
  });

  it("allowlist: exactly the DTO keys — no phone, image, deletedAt, updatedAt, token, ip", async () => {
    const tk = token("al");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const target = await addUser(tk, "t", { phone: "+62812345678", lastLoginAt: hoursAgo(2) });
    await db.update(users).set({ image: "https://example.test/a.png" }).where(eq(users.id, target));
    await addSession(target);
    await addSession(target);
    await addSession(target, new Date(Date.now() - HOUR_MS)); // expired

    const dto = await getUserForCms(admin, { userId: target });
    expect(Object.keys(dto).sort()).toEqual(
      [
        "activeSessionCount",
        "capabilities",
        "completedCount",
        "courseCount",
        "createdAt",
        "email",
        "emailVerified",
        "history",
        "id",
        "isSelf",
        "lastActiveAt",
        "loginMethods",
        "name",
        "role",
        "status",
      ].sort(),
    );
    expect(dto.activeSessionCount).toBe(2);
    expect(dto.isSelf).toBe(false);
    const json = JSON.stringify(dto);
    expect(json).not.toContain("+62812345678");
    expect(json).not.toContain("example.test/a.png");
    expect(json).not.toContain("tok-ua-");
  });

  it("capabilities follow the decision table for ADMIN and SUPER_ADMIN against every target role", async () => {
    const tk = token("cap");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const superAdmin = await newActor(`${tk}sup`, "SUPER_ADMIN");
    const targets: Record<Role, string> = {
      MEMBER: await addUser(tk, "m"),
      EDITOR: await addUser(tk, "e", { role: "EDITOR" }),
      ADMIN: await addUser(tk, "a", { role: "ADMIN" }),
      SUPER_ADMIN: await addUser(tk, "s", { role: "SUPER_ADMIN" }),
    };
    for (const id of Object.values(targets)) await addSession(id);

    for (const [role, id] of Object.entries(targets) as [Role, string][]) {
      const byAdmin = (await getUserForCms(admin, { userId: id })).capabilities;
      const adminReach = role === "MEMBER" || role === "EDITOR";
      expect(byAdmin, `ADMIN → ${role}`).toEqual({
        changeRole: false,
        suspend: adminReach,
        reactivate: false,
        revokeSessions: adminReach,
        locked: adminReach ? null : "RANK",
      });
      const bySuper = (await getUserForCms(superAdmin, { userId: id })).capabilities;
      expect(bySuper, `SUPER_ADMIN → ${role}`).toEqual({
        changeRole: true,
        suspend: true,
        reactivate: false,
        revokeSessions: true,
        locked: null,
      });
    }
    const self = await getUserForCms(superAdmin, { userId: superAdmin.id });
    expect(self.isSelf).toBe(true);
    expect(self.capabilities.locked).toBe("SELF");
  });
});

// --- riwayat admin --------------------------------------------------------

/** Fill a quiz with `count` one-point questions, key = first option. */
async function fillQuiz(quizId: string, count: number): Promise<void> {
  await db
    .update(quizzes)
    .set({ shuffleQuestions: false, shuffleOptions: false, durationMinutes: 10 })
    .where(eq(quizzes.id, quizId));
  for (let index = 0; index < count; index += 1) {
    const [question] = await db
      .insert(questions)
      .values({
        quizId,
        orderIndex: index + 1,
        type: "SINGLE_CHOICE",
        text: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: `Soal ${index + 1}` }] }] },
        explanation: { type: "doc", content: [{ type: "paragraph", content: [{ type: "text", text: "Pembahasan" }] }] },
        points: 1,
      })
      .returning();
    await db.insert(questionOptions).values([
      { questionId: question!.id, orderIndex: 0, text: "Opsi A", isCorrect: true },
      { questionId: question!.id, orderIndex: 1, text: "Opsi B", isCorrect: false },
    ]);
  }
}

/** A PUBLISHED one-lesson course built through the real services, the
 *  given member enrolled; returns the lesson. */
async function quizCourse(tk: string, member: Actor, editor: Actor) {
  const course = await createCourse(editor, {
    title: `Kursus riwayat ${tk}`,
    slug: `kursus-riwayat-${tk}`.toLowerCase(),
    level: "BEGINNER",
    summary: "Ringkasan netral untuk tes.",
  });
  const lesson = await createLesson(editor, course.id, { title: `Materi ${tk}` });
  await fillQuiz(lesson.quizId, 2);
  const [row] = await db
    .select({ finalQuizId: courses.finalQuizId })
    .from(courses)
    .where(eq(courses.id, course.id));
  await fillQuiz(row!.finalQuizId!, 2);
  await db.update(courses).set({ status: "PUBLISHED" }).where(eq(courses.id, course.id));
  await enrollInCourse(member, course.id);
  return { courseId: course.id, lesson };
}

/** Start → answer one → submit the lesson quiz; returns the attempt id. */
async function doLessonQuiz(member: Actor, lessonId: string, quizId: string): Promise<string> {
  const { attemptId } = await startLessonQuiz(member, { lessonId });
  const [key] = await db
    .select({ questionId: questions.id, optionId: questionOptions.id })
    .from(questionOptions)
    .innerJoin(questions, eq(questionOptions.questionId, questions.id))
    .where(and(eq(questions.quizId, quizId), eq(questionOptions.isCorrect, true)))
    .orderBy(questions.orderIndex)
    .limit(1);
  await saveQuizAnswer(member, { attemptId, ...key! });
  await submitQuizAttempt(member, { attemptId });
  return attemptId;
}

async function addUserAudit(
  actorId: string,
  targetId: string,
  action: string,
  createdAt: Date,
  extra: { before?: unknown; after?: unknown; entityType?: string } = {},
) {
  await db.insert(auditLogs).values({
    actorId,
    action,
    entityType: extra.entityType ?? "user",
    entityId: targetId,
    before: extra.before ?? {},
    after: extra.after ?? { reason: `Alasan ${action}` },
    createdAt,
  });
}

describe("getUserForCms — riwayat admin", () => {
  it("only this user's user.* rows and attempt.reset of THEIR attempts (real A7 resets); newest first; internalNote never sent", async () => {
    const tk = token("hst");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const editor = await newActor(`${tk}edt`, "EDITOR");
    const target = await newActor(`${tk}tgt`, "MEMBER");
    const other = await newActor(`${tk}oth`, "MEMBER");

    // Target: one attempt reset through a report decision, …
    const fixture = await quizCourse(`${tk}a`, target, editor);
    const reportedAttempt = await doLessonQuiz(target, fixture.lesson.id, fixture.lesson.quizId);
    const { number } = await createAttemptReport(target, reportedAttempt, {
      category: "SUBMIT_ERROR",
      description: "Halaman berubah putih setelah menekan tombol kumpulkan.",
    });
    await decideAttemptReport(admin, number, {
      decision: "APPROVE",
      reason: "Catatan sistem mendukung laporan ini.",
      internalNote: "CATATAN-INTERNAL-RAHASIA",
    });
    // … the OTHER user: a manual reset (must not appear for target).
    const otherFixture = await quizCourse(`${tk}b`, other, editor);
    const otherAttempt = await doLessonQuiz(other, otherFixture.lesson.id, otherFixture.lesson.quizId);
    await resetAttemptManually(admin, otherAttempt, { reason: "Reset milik pengguna lain." });

    // user.* rows for both users + actions outside the allowlist.
    await addUserAudit(admin.id, target.id, "user.suspend", hoursAgo(5), {
      before: { status: "ACTIVE" },
      after: { status: "SUSPENDED", reason: "Dinonaktifkan sementara.", revokedSessions: 1 },
    });
    await addUserAudit(admin.id, target.id, "user.role_change", hoursAgo(4), {
      before: { role: "MEMBER" },
      after: { role: "EDITOR", reason: "Ahli gizi baru.", revokedSessions: 0 },
    });
    await addUserAudit(admin.id, other.id, "user.suspend", hoursAgo(3));
    await addUserAudit(admin.id, target.id, "user.delete_everything", hoursAgo(2));
    await addUserAudit(admin.id, target.id, "attempt_report.reject", hoursAgo(1), {
      entityType: "quiz_attempt_report",
    });

    const dto = await getUserForCms(admin, { userId: target.id });
    expect(dto.history.map((entry) => entry.action)).toEqual([
      "attempt.reset",
      "user.role_change",
      "user.suspend",
    ]);
    expect(dto.history[0]).toMatchObject({
      actorName: `Netral ${tk}adm actor-admin`,
      reason: "Catatan sistem mendukung laporan ini.",
      fromRole: null,
      toRole: null,
    });
    expect(dto.history[1]).toMatchObject({
      reason: "Ahli gizi baru.",
      fromRole: "MEMBER",
      toRole: "EDITOR",
    });
    expect(JSON.stringify(dto)).not.toContain("CATATAN-INTERNAL-RAHASIA");
    expect(JSON.stringify(dto)).not.toContain(admin.id);

    const otherDto = await getUserForCms(admin, { userId: other.id });
    expect(otherDto.history.map((entry) => [entry.action, entry.reason])).toEqual([
      // The manual reset ran just now — newer than the 3-hours-old row.
      ["attempt.reset", "Reset milik pengguna lain."],
      ["user.suspend", "Alasan user.suspend"],
    ]);
  });

  it("at most 20 rows, newest first", async () => {
    const tk = token("lim");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const target = await addUser(tk, "t");
    for (let index = 0; index < 22; index += 1) {
      await addUserAudit(admin.id, target, "user.sessions_revoke", hoursAgo(30 - index), {
        before: { activeSessions: index },
        after: { activeSessions: 0 },
      });
    }
    const dto = await getUserForCms(admin, { userId: target });
    expect(dto.history).toHaveLength(20);
    const times = dto.history.map((entry) => entry.createdAt);
    expect(times).toEqual([...times].sort().reverse());
    expect(dto.history[0]?.reason).toBeNull();
  });
});

// --- mutasi (card S5-06 §4) -------------------------------------------------

const REASON = "Alasan admin yang cukup panjang.";

async function sessionIdsOf(userId: string): Promise<string[]> {
  const rows = await db
    .select({ id: sessions.id })
    .from(sessions)
    .where(eq(sessions.userId, userId));
  return rows.map((row) => row.id).sort();
}

async function userState(userId: string) {
  const [row] = await db
    .select({ role: users.role, status: users.status })
    .from(users)
    .where(eq(users.id, userId));
  return row!;
}

async function auditsFor(targetId: string) {
  return db
    .select({
      actorId: auditLogs.actorId,
      action: auditLogs.action,
      entityType: auditLogs.entityType,
      entityId: auditLogs.entityId,
      before: auditLogs.before,
      after: auditLogs.after,
      ip: auditLogs.ip,
    })
    .from(auditLogs)
    .where(and(eq(auditLogs.entityType, "user"), eq(auditLogs.entityId, targetId)))
    .orderBy(auditLogs.id);
}

/** 2 live + 1 expired session for `userId`; returns the ids. */
async function threeSessions(userId: string): Promise<string[]> {
  return [
    await addSession(userId),
    await addSession(userId),
    await addSession(userId, new Date(Date.now() - HOUR_MS)),
  ];
}

// --- S5-06b: "selesai" mengikuti nilai berlaku ----------------------------

/** Lesson quiz (1/2) then Final (1/2) → the course is COMPLETED. */
async function finishQuizCourse(
  member: Actor,
  fixture: Awaited<ReturnType<typeof quizCourse>>,
): Promise<void> {
  await doLessonQuiz(member, fixture.lesson.id, fixture.lesson.quizId);
  const [row] = await db
    .select({ finalQuizId: courses.finalQuizId })
    .from(courses)
    .where(eq(courses.id, fixture.courseId));
  const { attemptId } = await startFinalQuiz(member, { courseId: fixture.courseId });
  const [key] = await db
    .select({ questionId: questions.id, optionId: questionOptions.id })
    .from(questionOptions)
    .innerJoin(questions, eq(questionOptions.questionId, questions.id))
    .where(and(eq(questions.quizId, row!.finalQuizId!), eq(questionOptions.isCorrect, true)))
    .orderBy(questions.orderIndex)
    .limit(1);
  await saveQuizAnswer(member, { attemptId, ...key! });
  await submitQuizAttempt(member, { attemptId });
}

/** [list completedCount, detail head completedCount, detail rows not
 *  IN_PROGRESS] for one user — the three numbers that must agree. */
async function completedNumbers(admin: Actor, userId: string, q: string) {
  const page = await list(admin, { q });
  const item = page.items.find((entry) => entry.id === userId);
  const head = await getUserForCms(admin, { userId });
  const record = await getLearnerRecordForStaff(admin, { userId });
  return [
    item?.completedCount,
    head.completedCount,
    record.courses.filter((course) => course.status !== "IN_PROGRESS").length,
  ];
}

describe("completedCount — nilai berlaku setelah ulangi kursus (S5-06b)", () => {
  it("list = detail head = detail rows across never-reset, reset-without-result, reset-with-one-result and reset-finished-again", async () => {
    for (const [key, value] of [
      ["score.lesson_weight", 60],
      ["score.final_weight", 40],
    ] as const) {
      await pglite.query(
        `insert into system_settings (key, value)
         values ($1, $2::jsonb)
         on conflict (key) do update set value = excluded.value`,
        [key, JSON.stringify(value)],
      );
    }
    const tk = token("cyc");
    const admin = await newActor(`${tk}adm`, "ADMIN");
    const editor = await newActor(`${tk}edt`, "EDITOR");
    const member = await newActor(`${tk}p1`, "MEMBER");
    const second = await newActor(`${tk}p2`, "MEMBER");
    const confirm = { confirm: true };

    // A1: never reset, finished → counted.
    const a1 = await quizCourse(`${tk}a1`, member, editor);
    await finishQuizCourse(member, a1);
    // A2: never reset, one lesson result only → not counted.
    const a2 = await quizCourse(`${tk}a2`, member, editor);
    await doLessonQuiz(member, a2.lesson.id, a2.lesson.quizId);
    // B: reset, cycle 2 without a result → the snapshot counts.
    const b = await quizCourse(`${tk}b`, member, editor);
    await finishQuizCourse(member, b);
    await resetCourse(member, b.courseId, confirm);
    // C: reset, cycle 2 holds one lesson result → the running cycle rules.
    const c = await quizCourse(`${tk}c`, member, editor);
    await finishQuizCourse(member, c);
    await resetCourse(member, c.courseId, confirm);
    await doLessonQuiz(member, c.lesson.id, c.lesson.quizId);
    // D: reset, cycle 2 finished again → counted.
    const d = await quizCourse(`${tk}d`, member, editor);
    await finishQuizCourse(member, d);
    await resetCourse(member, d.courseId, confirm);
    await finishQuizCourse(member, d);

    // A second participant in B: finishes, resets, scores lesson 1 in
    // cycle 2 — must not move the first participant's number.
    await enrollInCourse(second, b.courseId);
    await finishQuizCourse(second, b);
    await resetCourse(second, b.courseId, confirm);
    await doLessonQuiz(second, b.lesson.id, b.lesson.quizId);

    expect(await completedNumbers(admin, member.id, `${tk}p1`)).toEqual([3, 3, 3]);
    const [listed, head, rows] = await completedNumbers(admin, second.id, `${tk}p2`);
    expect([listed, head]).toEqual([rows, rows]);
  });
});

describe("changeUserRole", () => {
  it("ADMIN → 403 BEFORE the body is parsed (an invalid body still answers 403)", async () => {
    const tk = token("cr403");
    const admin = await newActor(tk, "ADMIN");
    const target = await addUser(tk, "t");
    for (const body of [{ role: "BOGUS" }, { nothing: true }, null]) {
      await expect(changeUserRole(admin, target, body)).rejects.toBeInstanceOf(ForbiddenError);
    }
    expect((await userState(target)).role).toBe("MEMBER");
  });

  it("own account → 409 (SUPER_ADMIN), exact status", async () => {
    const tk = token("crself");
    const superAdmin = await newActor(tk, "SUPER_ADMIN");
    const error = await changeUserRole(superAdmin, superAdmin.id, {
      role: "ADMIN",
      reason: REASON,
    }).catch((caught: unknown) => caught);
    expect(error).toBeInstanceOf(ConflictError);
    expect((error as ConflictError).status).toBe(409);
    expect((await userState(superAdmin.id)).role).toBe("SUPER_ADMIN");
  });

  it("same role → 409; unverified + staff role → 409; unverified + Member → success", async () => {
    const tk = token("crg");
    const superAdmin = await newActor(tk, "SUPER_ADMIN");
    const member = await addUser(tk, "m");
    await expect(
      changeUserRole(superAdmin, member, { role: "MEMBER", reason: REASON }),
    ).rejects.toBeInstanceOf(ConflictError);

    const unverifiedMember = await addUser(tk, "um", { emailVerified: false });
    for (const role of ["EDITOR", "ADMIN", "SUPER_ADMIN"] as const) {
      const error = await changeUserRole(superAdmin, unverifiedMember, {
        role,
        reason: REASON,
      }).catch((caught: unknown) => caught);
      expect(error, role).toBeInstanceOf(ConflictError);
      expect((error as Error).message).toBe("Email pengguna ini belum terverifikasi.");
    }
    expect((await userState(unverifiedMember)).role).toBe("MEMBER");

    const unverifiedEditor = await addUser(tk, "ue", { role: "EDITOR", emailVerified: false });
    await expect(
      changeUserRole(superAdmin, unverifiedEditor, { role: "MEMBER", reason: REASON }),
    ).resolves.toEqual({ role: "MEMBER" });
  });

  it("success: role changes, every target session goes, other users' stay, one exact audit row", async () => {
    const tk = token("crok");
    const superAdmin = await newActor(tk, "SUPER_ADMIN");
    const target = await addUser(tk, "t");
    const bystander = await addUser(tk, "b");
    await threeSessions(target);
    const bystanderSessions = await threeSessions(bystander);

    await expect(
      changeUserRole(superAdmin, target, { role: "EDITOR", reason: `  ${REASON}  ` }),
    ).resolves.toEqual({ role: "EDITOR" });

    expect((await userState(target)).role).toBe("EDITOR");
    expect(await sessionIdsOf(target)).toEqual([]);
    expect(await sessionIdsOf(bystander)).toEqual([...bystanderSessions].sort());
    expect(await auditsFor(target)).toEqual([
      {
        actorId: superAdmin.id,
        action: "user.role_change",
        entityType: "user",
        entityId: target,
        before: { role: "MEMBER" },
        after: { role: "EDITOR", reason: REASON, revokedSessions: 2 },
        ip: null,
      },
    ]);
  });

  it("actor already MEMBER or SUSPENDED in the DB (argument still SUPER_ADMIN) → 403, nothing changes", async () => {
    const tk = token("crstale");
    for (const change of [{ role: "MEMBER" as const }, { status: "SUSPENDED" as const }]) {
      const stale = await newActor(`${tk}${Object.keys(change)[0]}`, "SUPER_ADMIN");
      await db.update(users).set(change).where(eq(users.id, stale.id));
      const target = await addUser(`${tk}${Object.keys(change)[0]}`, "t");
      const targetSessions = await threeSessions(target);

      await expect(
        changeUserRole(stale, target, { role: "EDITOR", reason: REASON }),
      ).rejects.toBeInstanceOf(ForbiddenError);
      await expect(
        setUserStatus(stale, target, { status: "SUSPENDED", reason: REASON }),
      ).rejects.toBeInstanceOf(ForbiddenError);
      await expect(revokeUserSessions(stale, target)).rejects.toBeInstanceOf(ForbiddenError);

      expect(await userState(target)).toEqual({ role: "MEMBER", status: "ACTIVE" });
      expect(await sessionIdsOf(target)).toEqual([...targetSessions].sort());
      expect(await auditsFor(target)).toEqual([]);
    }
  });

  it("missing or soft-deleted target → 404", async () => {
    const tk = token("cr404");
    const superAdmin = await newActor(tk, "SUPER_ADMIN");
    const deleted = await addUser(tk, "gone", { deletedAt: daysAgo(1) });
    for (const userId of [deleted, "tidak-ada", "a/b"]) {
      await expect(
        changeUserRole(superAdmin, userId, { role: "EDITOR", reason: REASON }),
      ).rejects.toBeInstanceOf(NotFoundError);
      await expect(
        setUserStatus(superAdmin, userId, { status: "SUSPENDED", reason: REASON }),
      ).rejects.toBeInstanceOf(NotFoundError);
      await expect(revokeUserSessions(superAdmin, userId)).rejects.toBeInstanceOf(
        NotFoundError,
      );
    }
    expect(await userState(deleted)).toEqual({ role: "MEMBER", status: "ACTIVE" });
  });
});

describe("setUserStatus", () => {
  it("ADMIN suspends MEMBER and EDITOR: sessions gone, exact audit", async () => {
    const tk = token("ss");
    const admin = await newActor(tk, "ADMIN");
    for (const role of ["MEMBER", "EDITOR"] as const) {
      const target = await addUser(tk, role.toLowerCase(), { role });
      await threeSessions(target);
      await expect(
        setUserStatus(admin, target, { status: "SUSPENDED", reason: REASON }),
      ).resolves.toEqual({ status: "SUSPENDED" });
      expect((await userState(target)).status).toBe("SUSPENDED");
      expect(await sessionIdsOf(target)).toEqual([]);
      expect(await auditsFor(target)).toEqual([
        {
          actorId: admin.id,
          action: "user.suspend",
          entityType: "user",
          entityId: target,
          before: { status: "ACTIVE" },
          after: { status: "SUSPENDED", reason: REASON, revokedSessions: 2 },
          ip: null,
        },
      ]);
    }
  });

  it("ADMIN on ADMIN / SUPER_ADMIN → 403; SUPER_ADMIN on ADMIN → success", async () => {
    const tk = token("ssrank");
    const admin = await newActor(tk, "ADMIN");
    const superAdmin = await newActor(tk, "SUPER_ADMIN");
    const otherAdmin = await addUser(tk, "a2", { role: "ADMIN" });
    const otherSuper = await addUser(tk, "s2", { role: "SUPER_ADMIN" });
    const adminSessions = await threeSessions(otherAdmin);
    for (const target of [otherAdmin, otherSuper]) {
      await expect(
        setUserStatus(admin, target, { status: "SUSPENDED", reason: REASON }),
      ).rejects.toBeInstanceOf(ForbiddenError);
      await expect(revokeUserSessions(admin, target)).rejects.toBeInstanceOf(ForbiddenError);
    }
    expect(await sessionIdsOf(otherAdmin)).toEqual([...adminSessions].sort());
    await expect(
      setUserStatus(superAdmin, otherAdmin, { status: "SUSPENDED", reason: REASON }),
    ).resolves.toEqual({ status: "SUSPENDED" });
    expect(await sessionIdsOf(otherAdmin)).toEqual([]);
  });

  it("own account → 409 for ADMIN and SUPER_ADMIN, exact status, even before the rank check", async () => {
    const tk = token("ssself");
    for (const role of ["ADMIN", "SUPER_ADMIN"] as const) {
      const actor = await newActor(tk, role);
      for (const run of [
        () => setUserStatus(actor, actor.id, { status: "SUSPENDED", reason: REASON }),
        () => revokeUserSessions(actor, actor.id),
      ]) {
        const error = await run().catch((caught: unknown) => caught);
        expect(error, role).toBeInstanceOf(ConflictError);
        expect((error as ConflictError).status).toBe(409);
        expect((error as Error).message).toBe(
          "Tindakan ini tidak bisa dilakukan pada akun Anda sendiri.",
        );
      }
      expect((await userState(actor.id)).status).toBe("ACTIVE");
    }
  });

  it("SUSPENDED → SUSPENDED and ACTIVE → ACTIVE → 409; reactivation creates no session, audited both ways", async () => {
    const tk = token("ssdup");
    const admin = await newActor(tk, "ADMIN");
    const target = await addUser(tk, "t");
    await expect(
      setUserStatus(admin, target, { status: "ACTIVE", reason: REASON }),
    ).rejects.toBeInstanceOf(ConflictError);
    await setUserStatus(admin, target, { status: "SUSPENDED", reason: REASON });
    await expect(
      setUserStatus(admin, target, { status: "SUSPENDED", reason: REASON }),
    ).rejects.toBeInstanceOf(ConflictError);

    await expect(
      setUserStatus(admin, target, { status: "ACTIVE", reason: "Diaktifkan kembali setelah dicek." }),
    ).resolves.toEqual({ status: "ACTIVE" });
    expect((await userState(target)).status).toBe("ACTIVE");
    expect(await sessionIdsOf(target)).toEqual([]);
    const audits = await auditsFor(target);
    expect(audits.map((row) => [row.action, row.before, row.after])).toEqual([
      [
        "user.suspend",
        { status: "ACTIVE" },
        { status: "SUSPENDED", reason: REASON, revokedSessions: 0 },
      ],
      [
        "user.reactivate",
        { status: "SUSPENDED" },
        { status: "ACTIVE", reason: "Diaktifkan kembali setelah dicek.", revokedSessions: 0 },
      ],
    ]);
  });

  it("a suspended user cannot sign in afterwards (service → Better Auth gate)", async () => {
    const tk = token("ssgate");
    const admin = await newActor(tk, "ADMIN");
    const base = "https://binzi-test.example.com";
    const auth = createAuthInstance({
      db,
      secret: "integration-test-secret-0123456789abcdef",
      baseURL: base,
      trustedOrigins: [base],
      captcha: null,
      mail: createMailCallbacks(async () => {}, { appUrl: base }),
    });
    const email = `${tk}-gate@example.com`;
    const call = (path: string, body: object) =>
      auth.handler(
        new Request(`${base}/api/auth${path}`, {
          method: "POST",
          headers: { "content-type": "application/json", origin: base, "x-forwarded-for": "203.0.113.200" },
          body: JSON.stringify(body),
        }),
      );
    await call("/sign-up/email", { name: "Netral Gerbang", email, password: "Gizi1234" });
    await db.update(users).set({ emailVerified: true }).where(eq(users.email, email));
    const [row] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    expect((await call("/sign-in/email", { email, password: "Gizi1234" })).status).toBe(200);
    expect(await sessionIdsOf(row!.id)).toHaveLength(1);

    await setUserStatus(admin, row!.id, { status: "SUSPENDED", reason: REASON });
    expect(await sessionIdsOf(row!.id)).toEqual([]);
    const refused = await call("/sign-in/email", { email, password: "Gizi1234" });
    expect(refused.status).toBe(403);
    expect(((await refused.json()) as { code?: string }).code).toBe("account_suspended");
    expect(await sessionIdsOf(row!.id)).toEqual([]);
  });
});

describe("revokeUserSessions", () => {
  it("1 expired + 2 live → revoked 2, all three rows gone, other users' sessions intact, audited", async () => {
    const tk = token("rv");
    const admin = await newActor(tk, "ADMIN");
    const target = await addUser(tk, "t", { role: "EDITOR" });
    const bystander = await addUser(tk, "b");
    await threeSessions(target);
    const kept = await threeSessions(bystander);
    const adminSession = await addSession(admin.id);

    await expect(revokeUserSessions(admin, target)).resolves.toEqual({ revoked: 2 });
    expect(await sessionIdsOf(target)).toEqual([]);
    expect(await sessionIdsOf(bystander)).toEqual([...kept].sort());
    expect(await sessionIdsOf(admin.id)).toEqual([adminSession]);
    expect(await auditsFor(target)).toEqual([
      {
        actorId: admin.id,
        action: "user.sessions_revoke",
        entityType: "user",
        entityId: target,
        before: { activeSessions: 2 },
        after: { activeSessions: 0 },
        ip: null,
      },
    ]);
    expect((await userState(target)).status).toBe("ACTIVE");
  });

  it("0 sessions → 200 { revoked: 0 } and still audited", async () => {
    const tk = token("rv0");
    const admin = await newActor(tk, "ADMIN");
    const target = await addUser(tk, "t");
    await expect(revokeUserSessions(admin, target)).resolves.toEqual({ revoked: 0 });
    expect((await auditsFor(target)).map((row) => [row.action, row.before])).toEqual([
      ["user.sessions_revoke", { activeSessions: 0 }],
    ]);
  });
});
