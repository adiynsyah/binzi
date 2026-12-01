// Integration tests for the course service over PGlite (card S1-01) — same
// harness pattern as src/lib/rbac.integration.test.ts: committed Drizzle
// migrations on a fresh in-memory database, direct user inserts, then the
// real service functions.
//
// Covers the card's "Selesai jika":
// - createCourse = one transaction: course row + empty FINAL quiz + ONE
//   audit row (after = the serialized DTO, ip null).
// - Duplicate slug, forbidden slug, similar title → ZodError with the right
//   field path (slug, slug, title) — the 400 + fields response shape.
// - Two concurrent createCourse with the same slug → one succeeds, one gets
//   the slug field error (never a 500).
// - The deterministic 23505 path: calling the queries-level transaction
//   directly with an existing slug (pre-check bypassed).
// - MEMBER → ForbiddenError BEFORE input parsing.
// - DTO allowlist: no column outside the explicit list ever leaves.
//
// Card S1-02 additions:
// - updateCourse (PATCH): every-field save with ONE course.update audit row
//   carrying before/after builder DTOs; no-op save writes and audits
//   nothing; similar-title/slug checks only fire when that field changed
//   (own title extended or case-only → 200); other course's title/slug and
//   forbidden slug → ZodError field errors; non-DRAFT → 409 with the row
//   untouched; isSequential-only save audits before ≠ after.
// - getCourseBuilder: course + outline + checklist + minQuestions in one
//   call; the TipTap description never crosses (review addition 2a).
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { and, asc, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { ZodError } from "zod";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import {
  auditLogs,
  courses,
  mediaAssets,
  questionOptions,
  questions,
  quizzes,
  systemSettings,
  users,
} from "@/db/schema";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { createLesson, updateLessonContent } from "@/modules/lesson/service";
import { createQuestion } from "@/modules/quiz/service";

// queries.ts carries "server-only" and imports the singleton `db` from
// "@/db". "server-only" throws outside a React Server bundle — stub it (same
// pattern as src/config/env.server.test.ts). "@/db" eagerly parses the server
// env and opens a postgres-js pool at import time; neither is wanted here.
// The factory's `db` is a Proxy that forwards every property access to the
// PGlite instance installed in beforeAll, so imports stay static while the
// swap happens later (vi.hoisted keeps the holder alive across the hoisted
// factory).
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

import * as courseQueries from "./queries";
import type { UpdateCourseInput } from "./schema";
import {
  createCourse,
  getCourseBuilder,
  getCourseDescriptionEditor,
  getCourseDetail,
  listCourseApprovalQueue,
  listCourses,
  clearCourseCover,
  publishCourse,
  setCourseCover,
  submitCourse,
  updateCourse,
  updateCourseDescription,
} from "./service";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let pglite: PGlite;
let db: Db;

const EDITOR = { id: "u-editor", role: "EDITOR" as const };
const EDITOR_B = { id: "u-editor-b", role: "EDITOR" as const };
const ADMIN = { id: "u-admin", role: "ADMIN" as const };
const SUPER_ADMIN = { id: "u-super", role: "SUPER_ADMIN" as const };
const MEMBER = { id: "u-member", role: "MEMBER" as const };

beforeAll(async () => {
  pglite = new PGlite();
  const pgliteDb = drizzle(pglite, { schema });
  await migrate(pgliteDb, {
    migrationsFolder: fileURLToPath(new URL("../../db/migrations", import.meta.url)),
  });
  db = pgliteDb as unknown as Db;
  dbHolder.current = pgliteDb;

  await db.insert(users).values([
    {
      id: EDITOR.id,
      name: "  ",
      email: "editor@example.com",
      emailVerified: true,
      role: "EDITOR",
    },
    {
      id: MEMBER.id,
      name: "Member Biasa",
      email: "member@example.com",
      emailVerified: true,
      role: "MEMBER",
    },
    {
      id: EDITOR_B.id,
      name: "Editor Beta",
      email: "editor-b@example.com",
      emailVerified: true,
      role: "EDITOR",
    },
    {
      id: ADMIN.id,
      name: "Admin Satu",
      email: "admin@example.com",
      emailVerified: true,
      role: "ADMIN",
    },
    {
      id: SUPER_ADMIN.id,
      name: "Super Satu",
      email: "super@example.com",
      emailVerified: true,
      role: "SUPER_ADMIN",
    },
  ]);

  // getCourseBuilder reads this fail-closed setting (card note: every
  // integration file installs it).
  await db
    .insert(systemSettings)
    .values({ key: "quiz.min_questions", value: 10 })
    .onConflictDoNothing({ target: systemSettings.key });
});

afterAll(async () => {
  await pglite.close();
});

/** Unique title+slug pair per call (prefix rule can never cross-match). */
let counter = 0;
function nextPair(prefix: string): { title: string; slug: string } {
  counter += 1;
  return {
    title: `${prefix} kursu ${counter}`,
    slug: `${prefix}-kursu-${counter}`,
  };
}

function inputFor(
  prefix: string,
  overrides: Partial<{ title: string; slug: string; summary: string }> = {},
) {
  const { title, slug } = nextPair(prefix);
  return {
    title,
    slug,
    level: "BEGINNER" as const,
    summary: "Ringkasan netral untuk tes.",
    ...overrides,
  };
}

describe("createCourse — one transaction", () => {
  it("writes course + empty FINAL quiz + one audit row, linked", async () => {
    const input = inputFor("tx");
    const dto = await createCourse(EDITOR, input);

    // Course row: DRAFT, final quiz linked, actor as creator/updater.
    const [courseRow] = await db.select().from(courses).where(eq(courses.id, dto.id));
    if (!courseRow) throw new Error("course row missing");
    expect(courseRow.status).toBe("DRAFT");
    expect(courseRow.createdBy).toBe(EDITOR.id);
    expect(courseRow.updatedBy).toBe(EDITOR.id);
    expect(courseRow.finalQuizId).toBe(dto.finalQuiz?.id);

    // Quiz row: FINAL with the card's defaults (21g "Sudah disiapkan kosong").
    const finalQuizId = courseRow.finalQuizId;
    if (!finalQuizId) throw new Error("finalQuizId missing");
    const [quiz] = await db
      .select()
      .from(quizzes)
      .where(eq(quizzes.id, finalQuizId));
    if (!quiz) throw new Error("quiz row missing");
    expect(quiz.type).toBe("FINAL");
    expect(quiz.title).toBe("Final Quiz");
    expect(quiz.durationMinutes).toBe(20);
    expect(quiz.passingScorePercent).toBe(70);
    expect(quiz.maxAttempts).toBe(1);
    expect(quiz.explanationPolicy).toBe("ALWAYS");

    // Exactly ONE audit row, after = the serialized DTO, ip null.
    const auditRows = await db
      .select()
      .from(auditLogs)
      .where(and(eq(auditLogs.entityType, "course"), eq(auditLogs.entityId, dto.id)));
    expect(auditRows).toHaveLength(1);
    const audit = auditRows[0];
    if (!audit) throw new Error("audit row missing");
    expect(audit.actorId).toBe(EDITOR.id);
    expect(audit.action).toBe("course.create");
    expect(audit.before).toBeNull();
    expect(audit.ip).toBeNull();
    expect(audit.after).toEqual(dto);
  });

  it("returns a DTO with exactly the allowlisted keys", async () => {
    const dto = await createCourse(EDITOR, inputFor("keys"));
    expect(Object.keys(dto).sort()).toEqual(
      [
        "id",
        "title",
        "slug",
        "summary",
        "description",
        "thumbnailUrl",
        "level",
        "status",
        "estimatedMinutes",
        "publishedAt",
        "enrollmentCount",
        "ownerName",
        "updatedAt",
        "finalQuiz",
      ].sort(),
    );
    // Blank name falls back to the email.
    expect(dto.ownerName).toBe("editor@example.com");
  });
});

describe("createCourse — field errors (400 + fields shape)", () => {
  it("duplicate slug → ZodError path slug", async () => {
    const first = await createCourse(EDITOR, inputFor("dup"));
    const result = createCourse(EDITOR, inputFor("dup", { slug: first.slug }));
    await expect(result).rejects.toBeInstanceOf(ZodError);
    await expect(result).rejects.toMatchObject({
      issues: [{ path: ["slug"] }],
    });
  });

  it("forbidden slug → ZodError path slug (schema rule)", async () => {
    const result = createCourse(EDITOR, inputFor("forb", { slug: "nilai" }));
    await expect(result).rejects.toBeInstanceOf(ZodError);
    await expect(result).rejects.toMatchObject({
      issues: [{ path: ["slug"], message: expect.stringContaining("nilai") }],
    });
  });

  it("similar title → ZodError path title with the 21f copy", async () => {
    const first = await createCourse(EDITOR, inputFor("sim"));
    // Existing title is a prefix of the new one (and vice versa case below).
    const longer = createCourse(EDITOR, inputFor("sim", { title: `${first.title} lanjutan` }));
    await expect(longer).rejects.toBeInstanceOf(ZodError);
    await expect(longer).rejects.toMatchObject({
      issues: [{ path: ["title"], message: expect.stringContaining(first.title) }],
    });

    const shorter = createCourse(EDITOR, inputFor("sim", { title: first.title.slice(0, 8) }));
    await expect(shorter).rejects.toBeInstanceOf(ZodError);
  });

  it("compares against ARCHIVED courses too", async () => {
    const first = await createCourse(EDITOR, inputFor("arc"));
    await db
      .update(courses)
      .set({ status: "ARCHIVED" })
      .where(eq(courses.id, first.id));

    const result = createCourse(EDITOR, inputFor("arc", { title: `${first.title} dua` }));
    await expect(result).rejects.toMatchObject({
      issues: [{ path: ["title"] }],
    });
  });

  it("identical title (auto-slug identical too) → path title, not slug", async () => {
    // Review item 2: the same title produces the same auto-slug, so BOTH
    // pre-checks would fire — the TITLE error must win (fixing the title
    // fixes the auto-slug; the slug branch is for hand-edited slugs).
    const first = await createCourse(EDITOR, inputFor("idt"));
    const result = createCourse(EDITOR, {
      title: first.title,
      slug: first.slug,
      level: "BEGINNER",
      summary: "Ringkasan netral untuk tes.",
    });
    await expect(result).rejects.toBeInstanceOf(ZodError);
    await expect(result).rejects.toMatchObject({
      issues: [{ path: ["title"] }],
    });
    await expect(result).rejects.not.toMatchObject({
      issues: [{ path: ["slug"] }],
    });
  });

  it("two concurrent creates with the same slug → one ok, one 400 slug (no 500)", async () => {
    const base = inputFor("cc");
    const a = { ...base, title: `${base.title} a` };
    const b = { ...base, title: `${base.title} b` };
    const results = await Promise.allSettled([
      createCourse(EDITOR, a),
      createCourse(EDITOR, b),
    ]);
    const fulfilled = results.filter((r) => r.status === "fulfilled");
    const rejected = results.filter((r) => r.status === "rejected");
    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason).toBeInstanceOf(ZodError);
    expect((rejected[0] as PromiseRejectedResult).reason).toMatchObject({
      issues: [{ path: ["slug"] }],
    });
  });

  it("unique violation at insert (pre-check bypassed) → ZodError path slug", async () => {
    // Deterministic 23505: the queries-level transaction itself, with a slug
    // that already exists. This is the path a concurrent request takes.
    const first = await createCourse(EDITOR, inputFor("uq"));

    // Rollback proof (review item 5): the FINAL quiz is inserted FIRST in
    // the transaction, so a failing course insert must take the quiz row
    // (and the audit row) down with it.
    const quizzesBefore = await db.$count(quizzes);
    const auditsBefore = await db.$count(auditLogs);

    const result = courseQueries.createCourseWithFinalQuiz(
      { ...inputFor("uq"), slug: first.slug },
      EDITOR.id,
    );
    await expect(result).rejects.toBeInstanceOf(ZodError);
    await expect(result).rejects.toMatchObject({
      issues: [{ path: ["slug"], message: expect.stringContaining(first.slug) }],
    });

    expect(await db.$count(quizzes)).toBe(quizzesBefore);
    expect(await db.$count(auditLogs)).toBe(auditsBefore);
  });
});

describe("guards", () => {
  it("MEMBER → ForbiddenError before the input is parsed", async () => {
    // Garbage input proves parsing never ran: a ZodError would mean it did.
    const result = createCourse(MEMBER, { bukan: "kontrak" });
    await expect(result).rejects.toBeInstanceOf(ForbiddenError);
    await expect(listCourses(MEMBER, {})).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("listCourses & getCourseDetail", () => {
  it("lists with lesson/quiz counts and per-status totals", async () => {
    const { items, counts } = await listCourses(EDITOR, {});
    expect(items.length).toBeGreaterThanOrEqual(2);
    for (const item of items) {
      expect(item.lessonCount).toBe(0);
      expect(item.finalQuizQuestionCount).toBe(0);
    }
    expect(counts.total).toBe(items.length);
    expect(counts.DRAFT).toBe(items.filter((i) => i.status === "DRAFT").length);
    expect(counts.total).toBe(
      counts.DRAFT + counts.IN_REVIEW + counts.PUBLISHED + counts.ARCHIVED,
    );

    const first = items[0];
    if (!first) throw new Error("list item missing");
    const filtered = await listCourses(EDITOR, { status: first.status });
    expect(filtered.items.every((i) => i.status === first.status)).toBe(true);

    const searched = await listCourses(EDITOR, { q: first.title.slice(0, 6) });
    expect(
      searched.items.some((i) => i.id === first.id),
    ).toBe(true);
  });

  it("getCourseDetail returns the DTO and 404s on an unknown id", async () => {
    const created = await createCourse(EDITOR, inputFor("det"));
    const dto = await getCourseDetail(EDITOR, { courseId: created.id });
    expect(dto.id).toBe(created.id);
    expect(dto.finalQuiz).toEqual({ id: expect.any(String), questionCount: 0 });

    await expect(
      getCourseDetail(EDITOR, { courseId: "8f38a3b3-9999-4999-8999-999999999999" }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

// ------------------------------------------------------ builder (card S1-02)

type BuilderCourse = Awaited<ReturnType<typeof getCourseBuilder>>["course"];

/** The settings form payload echoing a course's current values. */
function settingsFrom(
  course: BuilderCourse,
  overrides: Partial<UpdateCourseInput> = {},
): UpdateCourseInput {
  return {
    title: course.title,
    slug: course.slug,
    level: course.level,
    summary: course.summary ?? "",
    isSequential: course.isSequential,
    ...overrides,
  };
}

async function courseAudits(courseId: string) {
  return db
    .select()
    .from(auditLogs)
    .where(and(eq(auditLogs.entityType, "course"), eq(auditLogs.entityId, courseId)));
}

describe("updateCourse — PATCH builder settings (S1-02 §2)", () => {
  it("changes every field, writes ONE audit row with before/after builder DTOs", async () => {
    const created = await createCourse(EDITOR, inputFor("upd"));
    const { course: before } = await getCourseBuilder(EDITOR, { courseId: created.id });
    await expect(courseAudits(created.id)).resolves.toHaveLength(1); // just course.create

    const dto = await updateCourse(EDITOR, created.id, {
      title: `${before.title} revisi`,
      slug: `${before.slug}-revisi`,
      summary: "Ringkasan baru setelah simpan pengaturan.",
      level: "ADVANCED",
      // Column default is true (CRS-08) — flip to prove the field persists.
      isSequential: false,
    });

    expect(dto.title).toBe(`${before.title} revisi`);
    expect(dto.slug).toBe(`${before.slug}-revisi`);
    expect(dto.summary).toBe("Ringkasan baru setelah simpan pengaturan.");
    expect(dto.level).toBe("ADVANCED");
    expect(dto.isSequential).toBe(false);
    expect(dto.status).toBe("DRAFT");
    // Review addition 2a: the PATCH response is a builder DTO — the TipTap
    // description never crosses, only isDescriptionEmpty does.
    expect("description" in dto).toBe(false);
    expect(Object.keys(dto).sort()).toEqual(
      [
        "id",
        "title",
        "slug",
        "summary",
        "level",
        "status",
        "isSequential",
        "isDescriptionEmpty",
        "ownerName",
        "updatedAt",
        "finalQuiz",
        "cover",
      ].sort(),
    );

    // updated_by moved to the actor.
    const [row] = await db
      .select({ updatedBy: courses.updatedBy })
      .from(courses)
      .where(eq(courses.id, created.id));
    expect(row?.updatedBy).toBe(EDITOR.id);

    // Exactly ONE new audit row; before/after are the builder DTOs (CMS-12).
    const audits = await courseAudits(created.id);
    expect(audits).toHaveLength(2);
    const update = audits.find((a) => a.action === "course.update");
    if (!update) throw new Error("course.update audit row missing");
    expect(update.actorId).toBe(EDITOR.id);
    expect(update.ip).toBeNull();
    expect(update.before).toEqual(before);
    expect(update.after).toEqual(dto);
  });

  it("no change → current DTO back, no write, no audit", async () => {
    const created = await createCourse(EDITOR, inputFor("nc"));
    await db
      .update(courses)
      .set({ updatedAt: new Date("2020-01-01T00:00:00Z") })
      .where(eq(courses.id, created.id));

    const { course } = await getCourseBuilder(EDITOR, { courseId: created.id });
    const dto = await updateCourse(EDITOR, created.id, settingsFrom(course));

    expect(dto).toEqual(course);
    // Still only course.create — the no-op save audited nothing.
    expect(await courseAudits(created.id)).toHaveLength(1);
    const [row] = await db
      .select({ updatedAt: courses.updatedAt, updatedBy: courses.updatedBy })
      .from(courses)
      .where(eq(courses.id, created.id));
    expect(row?.updatedAt.getFullYear()).toBe(2020); // untouched
    expect(row?.updatedBy).toBe(EDITOR.id);
  });

  it("own title extended → 200 (self excluded from the similar-title check)", async () => {
    // Review addition 4: "judul-diem-diperpanjang" — the new title starts
    // with the course's OWN title, which must never block the save.
    const created = await createCourse(EDITOR, inputFor("own"));
    const { course } = await getCourseBuilder(EDITOR, { courseId: created.id });
    const dto = await updateCourse(
      EDITOR,
      created.id,
      settingsFrom(course, { title: `${course.title} lanjutan` }),
    );
    expect(dto.title).toBe(`${course.title} lanjutan`);
  });

  it("case-only title change → 200 (normalized comparison, change still written)", async () => {
    const created = await createCourse(EDITOR, inputFor("case"));
    const { course } = await getCourseBuilder(EDITOR, { courseId: created.id });
    const dto = await updateCourse(
      EDITOR,
      created.id,
      settingsFrom(course, { title: course.title.toUpperCase() }),
    );
    expect(dto.title).toBe(course.title.toUpperCase());
    const audits = await courseAudits(created.id);
    expect(audits.some((a) => a.action === "course.update")).toBe(true);
  });

  it("another course's similar title → ZodError path title", async () => {
    const other = await createCourse(EDITOR, inputFor("oth"));
    const created = await createCourse(EDITOR, inputFor("tgt"));
    const { course } = await getCourseBuilder(EDITOR, { courseId: created.id });
    await expect(
      updateCourse(
        EDITOR,
        created.id,
        settingsFrom(course, { title: `${other.title} ekstra` }),
      ),
    ).rejects.toBeInstanceOf(ZodError);
    await expect(
      updateCourse(
        EDITOR,
        created.id,
        settingsFrom(course, { title: `${other.title} ekstra` }),
      ),
    ).rejects.toMatchObject({ issues: [{ path: ["title"] }] });
  });

  it("another course's slug → ZodError path slug", async () => {
    const other = await createCourse(EDITOR, inputFor("slg"));
    const created = await createCourse(EDITOR, inputFor("slgt"));
    const { course } = await getCourseBuilder(EDITOR, { courseId: created.id });
    await expect(
      updateCourse(EDITOR, created.id, settingsFrom(course, { slug: other.slug })),
    ).rejects.toMatchObject({ issues: [{ path: ["slug"] }] });
  });

  it("forbidden slug → ZodError path slug (schema rule)", async () => {
    const created = await createCourse(EDITOR, inputFor("forb2"));
    const { course } = await getCourseBuilder(EDITOR, { courseId: created.id });
    await expect(
      updateCourse(EDITOR, created.id, settingsFrom(course, { slug: "nilai" })),
    ).rejects.toMatchObject({
      issues: [{ path: ["slug"], message: expect.stringContaining("nilai") }],
    });
  });

  it("isSequential-only change → audit with before ≠ after", async () => {
    // Review addition 2a: without isSequential in the DTO this save would
    // audit before === after. Column default is true (CRS-08) — flip it off.
    const created = await createCourse(EDITOR, inputFor("seq"));
    const { course } = await getCourseBuilder(EDITOR, { courseId: created.id });
    expect(course.isSequential).toBe(true);

    const dto = await updateCourse(
      EDITOR,
      created.id,
      settingsFrom(course, { isSequential: false }),
    );
    expect(dto.isSequential).toBe(false);

    const update = (await courseAudits(created.id)).find(
      (a) => a.action === "course.update",
    );
    if (!update) throw new Error("course.update audit row missing");
    const before = update.before as Record<string, unknown>;
    const after = update.after as Record<string, unknown>;
    expect(before).not.toEqual(after);
    // Everything except the switch (and the moved updated_at) is identical.
    expect({ ...before, isSequential: false, updatedAt: after.updatedAt }).toEqual(after);
  });

  it("non-DRAFT → ConflictError and the row is untouched", async () => {
    const created = await createCourse(EDITOR, inputFor("lock"));
    await db
      .update(courses)
      .set({ status: "IN_REVIEW" })
      .where(eq(courses.id, created.id));
    const [pinned] = await db
      .select({
        title: courses.title,
        updatedAt: courses.updatedAt,
        updatedBy: courses.updatedBy,
      })
      .from(courses)
      .where(eq(courses.id, created.id));
    if (!pinned) throw new Error("course row missing");

    const { course } = await getCourseBuilder(EDITOR, { courseId: created.id });
    await expect(
      updateCourse(EDITOR, created.id, settingsFrom(course, { summary: "Tidak tersimpan." })),
    ).rejects.toBeInstanceOf(ConflictError);

    const [after] = await db
      .select({
        title: courses.title,
        updatedAt: courses.updatedAt,
        updatedBy: courses.updatedBy,
      })
      .from(courses)
      .where(eq(courses.id, created.id));
    expect(after).toEqual(pinned);
    expect(await courseAudits(created.id)).toHaveLength(1); // only course.create
  });

  it("unknown course → NotFoundError", async () => {
    const other = await createCourse(EDITOR, inputFor("unk"));
    const { course } = await getCourseBuilder(EDITOR, { courseId: other.id });
    await expect(
      updateCourse(EDITOR, "8f38a3b3-9999-4999-8999-999999999999", settingsFrom(course)),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it("MEMBER → ForbiddenError before the input is parsed", async () => {
    const created = await createCourse(EDITOR, inputFor("mem"));
    await expect(
      updateCourse(MEMBER, created.id, { bukan: "kontrak" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

describe("getCourseBuilder — the whole page in one call (S1-02 §5)", () => {
  it("returns course + outline + checklist + minQuestions, description never crossing", async () => {
    const created = await createCourse(EDITOR, inputFor("bld"));
    const builder = await getCourseBuilder(EDITOR, { courseId: created.id });

    expect(builder.minQuestions).toBe(10);
    expect(builder.outline).toEqual([]);
    expect("description" in builder.course).toBe(false);
    expect(builder.course.finalQuiz).toEqual({
      id: expect.any(String),
      questionCount: 0,
      durationMinutes: 20,
    });

    // Wiring: the fresh course's rows feed the evaluator (CMS-06) — a new
    // course meets exactly the three filled-at-create items.
    expect(builder.checklist.total).toBe(7);
    expect(builder.checklist.met).toBe(3);
    expect(builder.checklist.missing).toEqual([
      "Deskripsi kursus belum diisi",
      "Sampul + teks alternatif belum dipasang",
      "Belum ada materi",
      "Final Quiz baru 0 dari 10 soal",
    ]);
    expect(builder.checklist.items.map((item) => item.label)).toContain(
      "Final Quiz ≥ 10 soal",
    );
  });

  it("unknown id → NotFoundError; MEMBER → ForbiddenError before parsing", async () => {
    await expect(
      getCourseBuilder(EDITOR, { courseId: "8f38a3b3-9999-4999-8999-999999999999" }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(getCourseBuilder(MEMBER, { bukan: "kontrak" })).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });
});

describe("updateCourseDescription & getCourseDescriptionEditor (card S1-04)", () => {
  const FILLED_DOC = {
    type: "doc",
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text: "Untuk ahli gizi baru." }],
      },
    ],
  };

  /** Same document with every object's keys in reverse order — jsonb
   *  re-orders keys, so the no-change compare must be structural. */
  const REORDERED_DOC = {
    content: [
      {
        content: [{ text: "Untuk ahli gizi baru.", type: "text" }],
        type: "paragraph",
      },
    ],
    type: "doc",
  };

  it("saves the validator-rebuilt doc and writes ONE summary-only audit row", async () => {
    const input = inputFor("dsk");
    const created = await createCourse(EDITOR, input);
    // Pin updated_at in the past so a would-be touch would be provable.
    await db
      .update(courses)
      .set({ updatedAt: new Date("2020-01-01T00:00:00Z") })
      .where(eq(courses.id, created.id));

    const dto = await updateCourseDescription(EDITOR, created.id, {
      description: FILLED_DOC,
    });

    // 200 DTO: id/updatedAt/isDescriptionEmpty — no document echo.
    expect(Object.keys(dto).sort()).toEqual([
      "id",
      "isDescriptionEmpty",
      "updatedAt",
    ]);
    expect(dto.id).toBe(created.id);
    expect(dto.isDescriptionEmpty).toBe(false);

    // Stored description = the validated document.
    const [row] = await db
      .select({ description: courses.description })
      .from(courses)
      .where(eq(courses.id, created.id));
    expect(row?.description).toEqual(FILLED_DOC);

    // Exactly ONE audit row for the save (course.create made its own),
    // summaries only, no document text anywhere.
    const audits = await db
      .select()
      .from(auditLogs)
      .where(
        and(
          eq(auditLogs.entityType, "course"),
          eq(auditLogs.entityId, created.id),
          eq(auditLogs.action, "course.update_description"),
        ),
      );
    expect(audits).toHaveLength(1);
    expect(audits[0]?.before).toEqual({ isDescriptionEmpty: true });
    expect(audits[0]?.after).toEqual({ isDescriptionEmpty: false });
    expect(JSON.stringify(audits[0])).not.toContain("Untuk ahli gizi baru.");
  });

  it("no change (same doc, different key order) → no write, no audit", async () => {
    const input = inputFor("dsk");
    const created = await createCourse(EDITOR, input);
    await updateCourseDescription(EDITOR, created.id, {
      description: FILLED_DOC,
    });
    await db
      .update(courses)
      .set({ updatedAt: new Date("2020-01-01T00:00:00Z") })
      .where(eq(courses.id, created.id));
    const auditsBefore = await db.$count(auditLogs);

    const dto = await updateCourseDescription(EDITOR, created.id, {
      description: REORDERED_DOC,
    });

    expect(dto.isDescriptionEmpty).toBe(false);
    const [row] = await db
      .select({ updatedAt: courses.updatedAt })
      .from(courses)
      .where(eq(courses.id, created.id));
    expect(row?.updatedAt.getFullYear()).toBe(2020);
    expect(await db.$count(auditLogs)).toBe(auditsBefore);
  });

  it("non-DRAFT → 409 and the description stays null", async () => {
    const input = inputFor("dsk");
    const created = await createCourse(EDITOR, input);
    await db
      .update(courses)
      .set({ status: "IN_REVIEW" })
      .where(eq(courses.id, created.id));
    const auditsBefore = await db.$count(auditLogs);

    await expect(
      updateCourseDescription(EDITOR, created.id, { description: FILLED_DOC }),
    ).rejects.toBeInstanceOf(ConflictError);

    const [row] = await db
      .select({ description: courses.description })
      .from(courses)
      .where(eq(courses.id, created.id));
    expect(row?.description).toBeNull();
    expect(await db.$count(auditLogs)).toBe(auditsBefore);
  });

  it("unknown course → 404; MEMBER → 403 BEFORE the input is parsed", async () => {
    await expect(
      updateCourseDescription(EDITOR, "8f38a3b3-9999-4999-8999-999999999999", {
        description: FILLED_DOC,
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    // Garbage input proves parsing never ran: a ZodError would mean it did.
    await expect(
      updateCourseDescription(MEMBER, "whatever", { bukan: "kontrak" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("V-08: an iframe document → ZodError on description.content.0.type, DB untouched", async () => {
    const input = inputFor("dsk");
    const created = await createCourse(EDITOR, input);
    const auditsBefore = await db.$count(auditLogs);

    const attempt = updateCourseDescription(EDITOR, created.id, {
      description: { type: "doc", content: [{ type: "iframe" }] },
    });
    await expect(attempt).rejects.toBeInstanceOf(ZodError);
    await attempt.catch((error: unknown) => {
      if (error instanceof ZodError) {
        expect(error.issues[0]?.path).toEqual([
          "description",
          "content",
          0,
          "type",
        ]);
      }
    });

    const [row] = await db
      .select({ description: courses.description })
      .from(courses)
      .where(eq(courses.id, created.id));
    expect(row?.description).toBeNull();
    expect(await db.$count(auditLogs)).toBe(auditsBefore);
  });

  it("getCourseDescriptionEditor: null → EMPTY_DOC; unknown → 404; MEMBER → 403", async () => {
    const input = inputFor("dsk");
    const created = await createCourse(EDITOR, input);

    const dto = await getCourseDescriptionEditor(EDITOR, {
      courseId: created.id,
    });
    expect(dto).toEqual({
      id: created.id,
      title: input.title,
      status: "DRAFT",
      description: { type: "doc", content: [{ type: "paragraph" }] },
    });

    await expect(
      getCourseDescriptionEditor(EDITOR, {
        courseId: "8f38a3b3-9999-4999-8999-999999999999",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      getCourseDescriptionEditor(MEMBER, { bukan: "kontrak" }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });
});

// ------------------------------------------- submit / publish (card S1-08)
//
// Covers the card's "Selesai jika" for §1–§3 and §6:
// - submitCourse: success (IN_REVIEW + reviewer = sender + updated_by + ONE
//   course.submit audit with exact before/after), reviewer = sender ≠
//   creator, ADMIN/SUPER_ADMIN/MEMBER → 403 with no write/audit, non-DRAFT
//   → 409, unknown id → 404.
// - Publish gate (checklist first, then quiz rules, lessons before FINAL):
//   every failure → 409 with the card's exact copy and DB/audit untouched.
// - publishCourse: ADMIN + SUPER_ADMIN success (PUBLISHED + published_at +
//   reviewer untouched + course.publish audit), EDITOR → 403, DRAFT/PUBLISHED
//   → 409, reviewer NULL → 409, min_questions raised after submit → 409,
//   question corrupted after submit → 409.
// - getCourseBuilder: review null before submit, filled after; actions per
//   role × status.
// - listCourseApprovalQueue: IN_REVIEW only, reviewed_at asc, EDITOR sees
//   own submissions only, NULL reviewer → reviewerName null, MEMBER → 403.

/** Neutral filled TipTap document shared by content + description fills. */
const TERBIT_DOC = {
  type: "doc",
  content: [
    {
      type: "paragraph",
      content: [{ type: "text", text: "Isi netral untuk tes kirim terbitkan." }],
    },
  ],
};

/** A rule-complete SINGLE_CHOICE question (unique text per prefix+number). */
function pgQuestionFor(prefix: string, n: number) {
  return {
    type: "SINGLE_CHOICE" as const,
    text: `${prefix} pertanyaan ${n}`,
    explanation: `${prefix} pembahasan ${n}`,
    options: [
      { text: `${prefix} opsi satu ${n}`, isCorrect: true },
      { text: `${prefix} opsi dua ${n}`, isCorrect: false },
      { text: `${prefix} opsi tiga ${n}`, isCorrect: false },
      { text: `${prefix} opsi empat ${n}`, isCorrect: false },
    ],
  };
}

/**
 * Build a course that passes the whole publish gate by default (card §1):
 * filled description, `lessons` lessons with content + `lessonQuestions`
 * rule-complete questions each, `finalQuestions` on the FINAL quiz. Every
 * knob exists so gate-failure tests can break exactly one item.
 */
async function fillCourseForSubmit(
  prefix: string,
  options: {
    lessons?: number;
    lessonQuestions?: number;
    finalQuestions?: number;
    description?: boolean;
    cover?: boolean;
  } = {},
) {
  const {
    lessons = 1,
    lessonQuestions = 10,
    finalQuestions = 10,
    description = true,
    cover = true,
  } = options;

  const created = await createCourse(EDITOR, inputFor(prefix));
  if (description) {
    await updateCourseDescription(EDITOR, created.id, {
      description: TERBIT_DOC,
    });
  }

  const lessonQuizIds: string[] = [];
  for (let index = 1; index <= lessons; index += 1) {
    const lesson = await createLesson(EDITOR, created.id, {
      title: `${created.title} materi ${index}`,
    });
    await updateLessonContent(
      EDITOR,
      { courseId: created.id, lessonId: lesson.id },
      { content: TERBIT_DOC },
    );
    for (let n = 1; n <= lessonQuestions; n += 1) {
      await createQuestion(EDITOR, { quizId: lesson.quizId }, pgQuestionFor(prefix, n));
    }
    lessonQuizIds.push(lesson.quizId);
  }

  if (cover) {
    // Card S1-06: item 5 of the gate — an IMAGE asset + per-use alt.
    await setCourseCover(EDITOR, created.id, {
      mediaId: await insertImageAsset(prefix),
      altText: "Teks alternatif netral",
    });
  }

  const finalQuizId = created.finalQuiz?.id;
  if (!finalQuizId) throw new Error("fillCourseForSubmit: final quiz missing");
  for (let n = 1; n <= finalQuestions; n += 1) {
    await createQuestion(EDITOR, { quizId: finalQuizId }, pgQuestionFor(prefix, n));
  }

  return { courseId: created.id, title: created.title, lessonQuizIds, finalQuizId };
}

/** Course audits filtered by action (owner review 11: never total rows). */
function actionAudits(
  courseId: string,
  action: "course.submit" | "course.publish",
) {
  return db
    .select()
    .from(auditLogs)
    .where(
      and(
        eq(auditLogs.entityType, "course"),
        eq(auditLogs.entityId, courseId),
        eq(auditLogs.action, action),
      ),
    );
}

async function courseRowOf(courseId: string) {
  const [row] = await db.select().from(courses).where(eq(courses.id, courseId));
  if (!row) throw new Error("course row missing");
  return row;
}

/** Gate failure side effect: still DRAFT, no reviewer, no submit audit. */
async function expectStillDraft(courseId: string) {
  const row = await courseRowOf(courseId);
  expect(row.status).toBe("DRAFT");
  expect(row.reviewerId).toBeNull();
  expect(row.reviewedAt).toBeNull();
  expect(await actionAudits(courseId, "course.submit")).toHaveLength(0);
}

/** Question ids of one quiz in stable order (order_index asc). */
async function questionIdsOf(quizId: string) {
  const rows = await db
    .select({ id: questions.id })
    .from(questions)
    .where(eq(questions.quizId, quizId))
    .orderBy(asc(questions.orderIndex));
  return rows.map((row) => row.id);
}

/** SQL-level corruption: flip the first incorrect option to correct. */
async function flipFirstIncorrectOptionTrue(questionId: string) {
  const candidates = await db
    .select({ id: questionOptions.id })
    .from(questionOptions)
    .where(
      and(
        eq(questionOptions.questionId, questionId),
        eq(questionOptions.isCorrect, false),
      ),
    )
    .orderBy(asc(questionOptions.orderIndex));
  const target = candidates[0];
  if (!target) throw new Error("no incorrect option to flip");
  await db
    .update(questionOptions)
    .set({ isCorrect: true })
    .where(eq(questionOptions.id, target.id));
}

describe("submitCourse — kirim untuk persetujuan (card S1-08 §2)", () => {
  it("success: IN_REVIEW, reviewer = sender, updated_by, ONE course.submit audit", async () => {
    const setup = await fillCourseForSubmit("sbm");

    const dto = await submitCourse(EDITOR, setup.courseId);
    expect(dto.status).toBe("IN_REVIEW");
    expect(dto.finalQuiz?.questionCount).toBe(10); // fresh post-lock count

    const row = await courseRowOf(setup.courseId);
    expect(row.status).toBe("IN_REVIEW");
    expect(row.reviewerId).toBe(EDITOR.id);
    expect(row.reviewedAt).toBeInstanceOf(Date);
    expect(row.updatedBy).toBe(EDITOR.id);

    const audits = await actionAudits(setup.courseId, "course.submit");
    expect(audits).toHaveLength(1);
    expect(audits[0]?.actorId).toBe(EDITOR.id);
    expect(audits[0]?.before).toEqual({ status: "DRAFT" });
    expect(audits[0]?.after).toEqual({
      status: "IN_REVIEW",
      reviewerId: EDITOR.id,
      reviewedAt: expect.any(String),
    });
    expect(audits[0]?.ip).toBeNull();
  });

  it("reviewer = the sender, not the creator", async () => {
    const setup = await fillCourseForSubmit("rvw"); // created by EDITOR

    const dto = await submitCourse(EDITOR_B, setup.courseId);
    expect(dto.status).toBe("IN_REVIEW");

    const row = await courseRowOf(setup.courseId);
    expect(row.createdBy).toBe(EDITOR.id);
    expect(row.reviewerId).toBe(EDITOR_B.id);
  });

  it("ADMIN, SUPER_ADMIN, MEMBER → 403 with no write and no audit", async () => {
    const setup = await fillCourseForSubmit("fbd");

    for (const actor of [ADMIN, SUPER_ADMIN, MEMBER]) {
      await expect(submitCourse(actor, setup.courseId)).rejects.toBeInstanceOf(
        ForbiddenError,
      );
    }

    await expectStillDraft(setup.courseId);
  });

  it("non-DRAFT → 409 with the exact copy (second submit)", async () => {
    const setup = await fillCourseForSubmit("nd");
    await submitCourse(EDITOR, setup.courseId);

    await expect(submitCourse(EDITOR, setup.courseId)).rejects.toMatchObject({
      message: "Kursus sudah dikirim atau terbit — hanya draf yang bisa dikirim.",
    });
  });

  it("unknown id → 404", async () => {
    await expect(
      submitCourse(EDITOR, "8f38a3b3-9999-4999-8999-999999999999"),
    ).rejects.toBeInstanceOf(NotFoundError);
  });
});

describe("submit gate — checklist first, then quiz rules (card S1-08 §1)", () => {
  it("no lessons → 409 checklist copy, DB + audit untouched", async () => {
    const setup = await fillCourseForSubmit("gtn", { lessons: 0 });

    await expect(submitCourse(EDITOR, setup.courseId)).rejects.toMatchObject({
      message: "Syarat terbit belum lengkap — lihat daftar syarat di halaman kursus.",
    });
    await expectStillDraft(setup.courseId);
  });

  it("lesson quiz with 9 questions → 409 checklist copy", async () => {
    const setup = await fillCourseForSubmit("gsq", { lessonQuestions: 9 });

    await expect(submitCourse(EDITOR, setup.courseId)).rejects.toMatchObject({
      message: "Syarat terbit belum lengkap — lihat daftar syarat di halaman kursus.",
    });
    await expectStillDraft(setup.courseId);
  });

  it("empty description → 409 checklist copy", async () => {
    const setup = await fillCourseForSubmit("gds", { description: false });

    await expect(submitCourse(EDITOR, setup.courseId)).rejects.toMatchObject({
      message: "Syarat terbit belum lengkap — lihat daftar syarat di halaman kursus.",
    });
    await expectStillDraft(setup.courseId);
  });

  it("two answer keys in lesson quiz q02 → exact violation copy", async () => {
    const setup = await fillCourseForSubmit("gkunci");
    const ids = await questionIdsOf(setup.lessonQuizIds[0]!);
    await flipFirstIncorrectOptionTrue(ids[1]!); // soal 02 → two keys

    await expect(submitCourse(EDITOR, setup.courseId)).rejects.toMatchObject({
      message: "Quiz materi 1, soal 02: Tandai tepat satu kunci jawaban.",
    });
    await expectStillDraft(setup.courseId);
  });

  it("NULL explanation in Final Quiz q01 → exact violation copy", async () => {
    const setup = await fillCourseForSubmit("gnull");
    const ids = await questionIdsOf(setup.finalQuizId);
    await db
      .update(questions)
      .set({ explanation: null })
      .where(eq(questions.id, ids[0]!));

    await expect(submitCourse(EDITOR, setup.courseId)).rejects.toMatchObject({
      message: "Final Quiz, soal 01: Pembahasan wajib diisi.",
    });
    await expectStillDraft(setup.courseId);
  });

  it("report order: lesson quiz violations before Final Quiz", async () => {
    const setup = await fillCourseForSubmit("gurut");
    const lessonIds = await questionIdsOf(setup.lessonQuizIds[0]!);
    await flipFirstIncorrectOptionTrue(lessonIds[1]!); // lesson q02: two keys
    const finalIds = await questionIdsOf(setup.finalQuizId);
    await db
      .update(questions)
      .set({ explanation: null })
      .where(eq(questions.id, finalIds[0]!)); // final q01: NULL explanation

    await expect(submitCourse(EDITOR, setup.courseId)).rejects.toMatchObject({
      message: "Quiz materi 1, soal 02: Tandai tepat satu kunci jawaban.",
    });
    await expectStillDraft(setup.courseId);
  });
});

describe("publishCourse — setujui & terbitkan (card S1-08 §2)", () => {
  it("ADMIN success: PUBLISHED, published_at, reviewer untouched, ONE course.publish audit", async () => {
    const setup = await fillCourseForSubmit("pbm");
    await submitCourse(EDITOR, setup.courseId);
    const submittedRow = await courseRowOf(setup.courseId);

    const dto = await publishCourse(ADMIN, setup.courseId);
    expect(dto.status).toBe("PUBLISHED");
    expect(dto.finalQuiz?.questionCount).toBe(10);

    const row = await courseRowOf(setup.courseId);
    expect(row.status).toBe("PUBLISHED");
    expect(row.publishedAt).toBeInstanceOf(Date);
    expect(row.reviewerId).toBe(EDITOR.id); // reviewer facts untouched
    expect(row.reviewedAt?.getTime()).toBe(submittedRow.reviewedAt?.getTime());

    const audits = await actionAudits(setup.courseId, "course.publish");
    expect(audits).toHaveLength(1);
    expect(audits[0]?.actorId).toBe(ADMIN.id);
    expect(audits[0]?.before).toEqual({ status: "IN_REVIEW" });
    expect(audits[0]?.after).toEqual({
      status: "PUBLISHED",
      publishedAt: expect.any(String),
    });
    expect(audits[0]?.ip).toBeNull();

    // The submit audit is still there (filtered per action, not totals).
    expect(await actionAudits(setup.courseId, "course.submit")).toHaveLength(1);
  });

  it("SUPER_ADMIN can publish too", async () => {
    const setup = await fillCourseForSubmit("pbsuper");
    await submitCourse(EDITOR, setup.courseId);

    const dto = await publishCourse(SUPER_ADMIN, setup.courseId);
    expect(dto.status).toBe("PUBLISHED");
    expect((await courseRowOf(setup.courseId)).status).toBe("PUBLISHED");
  });

  it("EDITOR → 403; DRAFT → 409; publishing again → 409", async () => {
    const setup = await fillCourseForSubmit("pgd");

    await expect(publishCourse(EDITOR, setup.courseId)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
    await expect(publishCourse(ADMIN, setup.courseId)).rejects.toMatchObject({
      message: "Kursus tidak sedang menunggu persetujuan.",
    });

    await submitCourse(EDITOR, setup.courseId);
    await publishCourse(ADMIN, setup.courseId);
    await expect(publishCourse(ADMIN, setup.courseId)).rejects.toMatchObject({
      message: "Kursus tidak sedang menunggu persetujuan.",
    });
  });

  it("reviewer NULL (SQL) → 409 with the exact copy", async () => {
    const setup = await fillCourseForSubmit("pnull");
    await submitCourse(EDITOR, setup.courseId);
    await db
      .update(courses)
      .set({ reviewerId: null })
      .where(eq(courses.id, setup.courseId));

    await expect(publishCourse(ADMIN, setup.courseId)).rejects.toMatchObject({
      message: "Penggarap belum tercatat — kursus harus dikirim ulang dari draf.",
    });
    expect((await courseRowOf(setup.courseId)).status).toBe("IN_REVIEW");
    expect(await actionAudits(setup.courseId, "course.publish")).toHaveLength(0);
  });

  it("min_questions raised after submit → 409 checklist (then restored)", async () => {
    const setup = await fillCourseForSubmit("pmin");
    await submitCourse(EDITOR, setup.courseId);

    try {
      await db
        .update(systemSettings)
        .set({ value: 11 })
        .where(eq(systemSettings.key, "quiz.min_questions"));

      await expect(publishCourse(ADMIN, setup.courseId)).rejects.toMatchObject({
        message: "Syarat terbit belum lengkap — lihat daftar syarat di halaman kursus.",
      });
      expect((await courseRowOf(setup.courseId)).status).toBe("IN_REVIEW");
    } finally {
      await db
        .update(systemSettings)
        .set({ value: 10 })
        .where(eq(systemSettings.key, "quiz.min_questions"));
    }
  });

  it("question corrupted after submit → 409 rule copy", async () => {
    const setup = await fillCourseForSubmit("pcorrupt");
    await submitCourse(EDITOR, setup.courseId);
    const ids = await questionIdsOf(setup.finalQuizId);
    await db
      .update(questions)
      .set({ explanation: null })
      .where(eq(questions.id, ids[0]!));

    await expect(publishCourse(ADMIN, setup.courseId)).rejects.toMatchObject({
      message: "Final Quiz, soal 01: Pembahasan wajib diisi.",
    });
    expect((await courseRowOf(setup.courseId)).status).toBe("IN_REVIEW");
  });
});

describe("getCourseBuilder — review + actions (card S1-08 §3)", () => {
  it("DRAFT: review null, actions per role", async () => {
    const setup = await fillCourseForSubmit("act");

    const asEditor = await getCourseBuilder(EDITOR, { courseId: setup.courseId });
    expect(asEditor.course.status).toBe("DRAFT");
    expect(asEditor.review).toBeNull();
    expect(asEditor.actions).toEqual({ canSubmit: true, canPublish: false });

    const asAdmin = await getCourseBuilder(ADMIN, { courseId: setup.courseId });
    expect(asAdmin.review).toBeNull();
    expect(asAdmin.actions).toEqual({ canSubmit: false, canPublish: false });
  });

  it("IN_REVIEW: review filled (blank name → email), actions flip", async () => {
    const setup = await fillCourseForSubmit("actrvw");
    await submitCourse(EDITOR, setup.courseId);

    const asEditor = await getCourseBuilder(EDITOR, { courseId: setup.courseId });
    expect(asEditor.course.status).toBe("IN_REVIEW");
    expect(asEditor.review).toEqual({
      reviewerName: "editor@example.com", // u-editor has a blank name
      reviewedAt: expect.any(String),
    });
    expect(asEditor.actions).toEqual({ canSubmit: false, canPublish: false });

    const asAdmin = await getCourseBuilder(ADMIN, { courseId: setup.courseId });
    expect(asAdmin.actions).toEqual({ canSubmit: false, canPublish: true });
  });

  it("PUBLISHED: every action false, review stays", async () => {
    const setup = await fillCourseForSubmit("actpb");
    await submitCourse(EDITOR, setup.courseId);
    await publishCourse(ADMIN, setup.courseId);

    const asAdmin = await getCourseBuilder(ADMIN, { courseId: setup.courseId });
    expect(asAdmin.course.status).toBe("PUBLISHED");
    expect(asAdmin.actions).toEqual({ canSubmit: false, canPublish: false });
    expect(asAdmin.review?.reviewerName).toBe("editor@example.com");
  });
});

describe("listCourseApprovalQueue (card S1-08 §6)", () => {
  it("IN_REVIEW only, reviewed_at asc, EDITOR sees own only, MEMBER → 403", async () => {
    const a = await fillCourseForSubmit("qa");
    const b = await fillCourseForSubmit("qb");
    await submitCourse(EDITOR, a.courseId);
    await submitCourse(EDITOR_B, b.courseId);
    // Pin reviewed_at: same-millisecond collisions would make the order
    // assertion flaky, and the queue sorts on reviewed_at asc.
    await db
      .update(courses)
      .set({ reviewedAt: new Date("2026-01-01T00:00:00Z") })
      .where(eq(courses.id, a.courseId));
    await db
      .update(courses)
      .set({ reviewedAt: new Date("2026-02-02T00:00:00Z") })
      .where(eq(courses.id, b.courseId));
    // A DRAFT course and a PUBLISHED course must never appear.
    const draftOnly = await fillCourseForSubmit("qd");
    const done = await fillCourseForSubmit("qdone");
    await submitCourse(EDITOR, done.courseId);
    await publishCourse(ADMIN, done.courseId);

    const adminQueue = await listCourseApprovalQueue(ADMIN);
    const aIndex = adminQueue.findIndex((item) => item.id === a.courseId);
    const bIndex = adminQueue.findIndex((item) => item.id === b.courseId);
    expect(aIndex).toBeGreaterThanOrEqual(0);
    expect(bIndex).toBeGreaterThanOrEqual(0);
    expect(aIndex).toBeLessThan(bIndex); // reviewed_at asc

    expect(adminQueue[aIndex]).toMatchObject({
      id: a.courseId,
      title: a.title,
      reviewerName: "editor@example.com",
      reviewedAt: "2026-01-01T00:00:00.000Z",
    });
    expect(adminQueue[bIndex]).toMatchObject({
      reviewerName: "Editor Beta",
      reviewedAt: "2026-02-02T00:00:00.000Z",
    });
    expect(adminQueue.some((item) => item.id === draftOnly.courseId)).toBe(false);
    expect(adminQueue.some((item) => item.id === done.courseId)).toBe(false);

    const editorQueue = await listCourseApprovalQueue(EDITOR);
    expect(editorQueue.some((item) => item.id === a.courseId)).toBe(true);
    expect(editorQueue.some((item) => item.id === b.courseId)).toBe(false);

    await expect(listCourseApprovalQueue(MEMBER)).rejects.toBeInstanceOf(
      ForbiddenError,
    );
  });

  it("NULL reviewer stays in the ADMIN queue with reviewerName null", async () => {
    const c = await fillCourseForSubmit("qc");
    await submitCourse(EDITOR, c.courseId);
    await db
      .update(courses)
      .set({ reviewerId: null })
      .where(eq(courses.id, c.courseId));

    const queue = await listCourseApprovalQueue(ADMIN);
    const item = queue.find((entry) => entry.id === c.courseId);
    expect(item).toBeDefined();
    expect(item?.reviewerName).toBeNull();
    expect(item?.reviewedAt).toEqual(expect.any(String));
  });
});

// ------------------------------------------------------------ card S1-06

let imageCounter = 0;
/** A neutral IMAGE asset row (the media module's upload path is tested in
 *  its own module; here only the FK target matters). */
async function insertImageAsset(
  prefix: string,
  type: "IMAGE" | "VIDEO" = "IMAGE",
): Promise<string> {
  imageCounter += 1;
  const tail = String(imageCounter).padStart(12, "0");
  const rows = await db
    .insert(mediaAssets)
    .values({
      type,
      storageKey: `images/2026/12/00000000-0000-4000-8000-${tail}.png`,
      filename: `${prefix}-${imageCounter}.png`,
      mimeType: type === "IMAGE" ? "image/png" : "video/mp4",
      sizeBytes: 100,
      width: 1600,
      height: 900,
      altText: "Alt bawaan aset",
      uploadedBy: EDITOR.id,
    })
    .returning({ id: mediaAssets.id });
  return rows[0]!.id;
}

function coverAudits(courseId: string, action: string) {
  return db
    .select({ before: auditLogs.before, after: auditLogs.after })
    .from(auditLogs)
    .where(and(eq(auditLogs.entityId, courseId), eq(auditLogs.action, action)));
}

describe("setCourseCover / clearCourseCover (card S1-06 §3)", () => {
  it("sets the cover with a per-use alt; asset alt untouched; ONE course.cover_set audit", async () => {
    const created = await createCourse(EDITOR, inputFor("cov1"));
    const mediaId = await insertImageAsset("cov1");

    const dto = await setCourseCover(EDITOR, created.id, {
      mediaId,
      altText: "  Alt khusus kursus  ",
    });
    expect(dto.cover).toEqual({ id: mediaId, alt: "Alt khusus kursus", width: 1600, height: 900 });

    const [asset] = await db
      .select({ altText: mediaAssets.altText })
      .from(mediaAssets)
      .where(eq(mediaAssets.id, mediaId));
    expect(asset?.altText).toBe("Alt bawaan aset");

    const audits = await coverAudits(created.id, "course.cover_set");
    expect(audits).toHaveLength(1);
    expect(audits[0]!.before).toEqual({ cover: null });
    expect(audits[0]!.after).toEqual({
      cover: { mediaId, filename: "cov1-" + String(imageCounter) + ".png", alt: "Alt khusus kursus" },
    });
    expect(JSON.stringify(audits[0])).not.toContain("images/");

    // Same asset + same alt again → no write, no second audit.
    await setCourseCover(EDITOR, created.id, { mediaId, altText: "Alt khusus kursus" });
    await expect(coverAudits(created.id, "course.cover_set")).resolves.toHaveLength(1);
  });

  it("the builder checklist item 5 follows the cover", async () => {
    const created = await createCourse(EDITOR, inputFor("cov2"));
    const coverItem = async () =>
      (await getCourseBuilder(EDITOR, { courseId: created.id })).checklist.items.find(
        (item) => item.key === "cover",
      )?.met;
    expect(await coverItem()).toBe(false);
    await setCourseCover(EDITOR, created.id, {
      mediaId: await insertImageAsset("cov2"),
      altText: "Alt",
    });
    expect(await coverItem()).toBe(true);
    await clearCourseCover(EDITOR, created.id);
    expect(await coverItem()).toBe(false);
  });

  it("clear → cover null + ONE course.cover_clear audit; clearing again writes nothing", async () => {
    const created = await createCourse(EDITOR, inputFor("cov3"));
    const mediaId = await insertImageAsset("cov3");
    await setCourseCover(EDITOR, created.id, { mediaId, altText: "Alt" });

    const dto = await clearCourseCover(EDITOR, created.id);
    expect(dto.cover).toBeNull();
    await clearCourseCover(EDITOR, created.id);
    const audits = await coverAudits(created.id, "course.cover_clear");
    expect(audits).toHaveLength(1);
    expect(audits[0]!.after).toEqual({ cover: null });
    expect(audits[0]!.before).toMatchObject({ cover: { mediaId, alt: "Alt" } });
  });

  it("a course that is not DRAFT → 409, cover unchanged", async () => {
    const filled = await fillCourseForSubmit("cov4");
    await submitCourse(EDITOR, filled.courseId);
    const before = await getCourseBuilder(EDITOR, { courseId: filled.courseId });

    await expect(
      setCourseCover(EDITOR, filled.courseId, {
        mediaId: await insertImageAsset("cov4b"),
        altText: "Alt",
      }),
    ).rejects.toBeInstanceOf(ConflictError);
    await expect(clearCourseCover(EDITOR, filled.courseId)).rejects.toBeInstanceOf(
      ConflictError,
    );
    const after = await getCourseBuilder(EDITOR, { courseId: filled.courseId });
    expect(after.course.cover).toEqual(before.course.cover);
  });

  it("an unknown asset or a VIDEO asset → 404; a malformed id or blank alt → 400", async () => {
    const created = await createCourse(EDITOR, inputFor("cov5"));
    await expect(
      setCourseCover(EDITOR, created.id, {
        mediaId: "11111111-1111-4111-8111-111111111111",
        altText: "Alt",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      setCourseCover(EDITOR, created.id, {
        mediaId: await insertImageAsset("cov5", "VIDEO"),
        altText: "Alt",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      setCourseCover(EDITOR, created.id, { mediaId: "bukan-uuid", altText: "Alt" }),
    ).rejects.toBeInstanceOf(ZodError);
    await expect(
      setCourseCover(EDITOR, created.id, {
        mediaId: await insertImageAsset("cov5b"),
        altText: "   ",
      }),
    ).rejects.toBeInstanceOf(ZodError);
  });

  it("unknown course → 404; MEMBER → 403 before parsing", async () => {
    await expect(
      setCourseCover(EDITOR, "8f38a3b3-9999-4999-8999-999999999999", {
        mediaId: await insertImageAsset("cov6"),
        altText: "Alt",
      }),
    ).rejects.toBeInstanceOf(NotFoundError);
    await expect(
      setCourseCover(MEMBER, "8f38a3b3-9999-4999-8999-999999999999", { bukan: 1 }),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("submit gate: a course without a cover → 409 checklist, stays DRAFT", async () => {
    const filled = await fillCourseForSubmit("cov7", { cover: false });
    await expect(submitCourse(EDITOR, filled.courseId)).rejects.toBeInstanceOf(
      ConflictError,
    );
    await expectStillDraft(filled.courseId);
  });

  it("submit gate: a cover whose alt was blanked by SQL → 409 (alt counts)", async () => {
    const filled = await fillCourseForSubmit("cov8");
    await db.update(courses).set({ coverAlt: "  " }).where(eq(courses.id, filled.courseId));
    await expect(submitCourse(EDITOR, filled.courseId)).rejects.toBeInstanceOf(
      ConflictError,
    );
  });

  it("public catalog + detail carry the cover after publishing", async () => {
    const filled = await fillCourseForSubmit("cov9");
    await submitCourse(EDITOR, filled.courseId);
    const published = await publishCourse(ADMIN, filled.courseId);
    expect(published.cover).toMatchObject({ alt: "Teks alternatif netral", width: 1600 });

    const { getPublicCatalog, getPublicCourse } = await import("./service");
    const card = (await getPublicCatalog()).find((c) => c.slug === published.slug);
    expect(card?.cover).toMatchObject({ alt: "Teks alternatif netral", height: 900 });
    expect((await getPublicCourse(published.slug)).cover?.id).toBe(published.cover?.id);
  });
});
