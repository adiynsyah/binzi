// Integration tests for "Ulangi kursus" (card S5-07) over PGlite — the
// recovery-module harness: committed migrations (0004 included) on a fresh
// in-memory database, real course/lesson services to build rows, and the
// REAL attempt / progress / recovery services to produce state.
//
// PGlite is ONE connection: concurrent transactions serialize, so the lock
// races (double click, a course reset committing while a staff reset
// waits) are proven in e2e against real Postgres; here every ordering is
// exercised sequentially.
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { ZodError } from "zod";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import {
  courses,
  enrollmentCycles,
  enrollments,
  lessonProgress,
  questionOptions,
  questions,
  quizAttempts,
  quizzes,
  users,
} from "@/db/schema";
import { ConflictError, ForbiddenError, NotFoundError } from "@/lib/errors";
import { createCourse } from "@/modules/course/service";
import { createLesson } from "@/modules/lesson/service";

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
  getGradesPage,
  getLearnerRecordForStaff,
  saveQuizAnswer,
  startFinalQuiz,
  startLessonQuiz,
  submitQuizAttempt,
} from "@/modules/attempt/service";
import {
  createAttemptReport,
  findUserForManualReset,
  getAttemptReportPage,
  resetAttemptManually,
} from "@/modules/recovery/service";

import {
  enrollInCourse,
  getCourseProgressPage,
  getMyCoursesPage,
  resetCourse,
} from "./service";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

let pglite: PGlite;
let db: Db;

type Actor = {
  id: string;
  role: "MEMBER" | "EDITOR" | "ADMIN" | "SUPER_ADMIN";
  status: "ACTIVE";
};

const EDITOR: Actor = { id: "u-cr-editor", role: "EDITOR", status: "ACTIVE" };
const ADMIN: Actor = { id: "u-cr-admin", role: "ADMIN", status: "ACTIVE" };
const CONFIRM = { confirm: true };
const REASON = "Catatan sistem mendukung reset ini.";

async function setWeights(lesson: number, final: number): Promise<void> {
  for (const [key, value] of [
    ["score.lesson_weight", lesson],
    ["score.final_weight", final],
  ] as const) {
    await pglite.query(
      `insert into system_settings (key, value)
       values ($1, $2::jsonb)
       on conflict (key) do update set value = excluded.value`,
      [key, JSON.stringify(value)],
    );
  }
}

beforeAll(async () => {
  pglite = new PGlite();
  const pgliteDb = drizzle(pglite, { schema });
  await migrate(pgliteDb, {
    migrationsFolder: fileURLToPath(new URL("../../db/migrations", import.meta.url)),
  });
  db = pgliteDb as unknown as Db;
  dbHolder.current = pgliteDb;

  await db.insert(users).values([
    { id: EDITOR.id, name: "Editor Siklus", email: "cr-editor@example.com", emailVerified: true, role: "EDITOR" },
    { id: ADMIN.id, name: "Admin Siklus", email: "cr-admin@example.com", emailVerified: true, role: "ADMIN" },
  ]);
  await setWeights(60, 40);
});

afterAll(async () => {
  await pglite.close();
});

// --- builders ------------------------------------------------------------

let counter = 0;
function nextToken(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

async function newMember(prefix: string): Promise<Actor> {
  const token = nextToken(prefix);
  const id = `u-cr-${token}`;
  await db.insert(users).values({
    id,
    name: `Peserta ${token}`,
    email: `${token}@example.com`,
    emailVerified: true,
    role: "MEMBER",
  });
  return { id, role: "MEMBER", status: "ACTIVE" };
}

async function fillQuiz(quizId: string, count: number): Promise<void> {
  await db
    .update(quizzes)
    .set({ shuffleQuestions: false, shuffleOptions: false, durationMinutes: 10 })
    .where(eq(quizzes.id, quizId));
  for (let index = 0; index < count; index += 1) {
    const doc = (text: string) => ({
      type: "doc",
      content: [{ type: "paragraph", content: [{ type: "text", text }] }],
    });
    const [question] = await db
      .insert(questions)
      .values({
        quizId,
        orderIndex: index + 1,
        type: "SINGLE_CHOICE",
        text: doc(`Soal netral ${index + 1}`),
        explanation: doc(`Pembahasan netral ${index + 1}`),
        points: 1,
      })
      .returning();
    await db.insert(questionOptions).values([
      { questionId: question!.id, orderIndex: 0, text: "Opsi A", isCorrect: true },
      { questionId: question!.id, orderIndex: 1, text: "Opsi B", isCorrect: false },
    ]);
  }
}

type Fixture = {
  member: Actor;
  courseId: string;
  courseSlug: string;
  finalQuizId: string;
  lessons: { id: string; slug: string; quizId: string }[];
};

/** PUBLISHED sequential course: two video-less lessons with a 4-question
 *  quiz each + a 4-question Final; a fresh MEMBER enrolled. */
async function cycleCourse(prefix: string): Promise<Fixture> {
  const member = await newMember(prefix);
  const token = nextToken(prefix);
  const course = await createCourse(EDITOR, {
    title: `Kursus ${token}`,
    slug: `kursus-${token}`,
    level: "BEGINNER",
    summary: "Ringkasan netral untuk tes.",
  });
  const lessonRows = [
    await createLesson(EDITOR, course.id, { title: `Materi satu ${token}` }),
    await createLesson(EDITOR, course.id, { title: `Materi dua ${token}` }),
  ];
  for (const lesson of lessonRows) await fillQuiz(lesson.quizId, 4);
  const [courseRow] = await db
    .select({ finalQuizId: courses.finalQuizId })
    .from(courses)
    .where(eq(courses.id, course.id));
  await fillQuiz(courseRow!.finalQuizId!, 4);
  await db.update(courses).set({ status: "PUBLISHED" }).where(eq(courses.id, course.id));
  await enrollInCourse(member, course.id);
  return {
    member,
    courseId: course.id,
    courseSlug: course.slug,
    finalQuizId: courseRow!.finalQuizId!,
    lessons: lessonRows.map((row) => ({ id: row.id, slug: row.slug, quizId: row.quizId })),
  };
}

async function answerAttempt(member: Actor, attemptId: string, quizId: string, correct: number) {
  const rows = await db
    .select({ questionId: questions.id, optionId: questionOptions.id })
    .from(questionOptions)
    .innerJoin(questions, eq(questionOptions.questionId, questions.id))
    .where(and(eq(questions.quizId, quizId), eq(questionOptions.isCorrect, true)))
    .orderBy(questions.orderIndex);
  for (const row of rows.slice(0, correct)) {
    await saveQuizAnswer(member, { attemptId, questionId: row.questionId, optionId: row.optionId });
  }
}

async function doLessonQuiz(fixture: Fixture, index: number, correct: number): Promise<string> {
  const lesson = fixture.lessons[index]!;
  const { attemptId } = await startLessonQuiz(fixture.member, { lessonId: lesson.id });
  await answerAttempt(fixture.member, attemptId, lesson.quizId, correct);
  await submitQuizAttempt(fixture.member, { attemptId });
  return attemptId;
}

async function doFinal(fixture: Fixture, correct: number): Promise<string> {
  const { attemptId } = await startFinalQuiz(fixture.member, { courseId: fixture.courseId });
  await answerAttempt(fixture.member, attemptId, fixture.finalQuizId, correct);
  await submitQuizAttempt(fixture.member, { attemptId });
  return attemptId;
}

/** Lessons 2/4 = 50 and 3/4 = 75 (average 62.5), Final 2/4 = 50 →
 *  Nilai Akhir 62.5 × 60% + 50 × 40% = 57.5, status COMPLETED (50 < 70). */
async function finishedCourse(prefix: string) {
  const fixture = await cycleCourse(prefix);
  const lesson1 = await doLessonQuiz(fixture, 0, 2);
  const lesson2 = await doLessonQuiz(fixture, 1, 3);
  const final = await doFinal(fixture, 2);
  return { fixture, lesson1, lesson2, final };
}

async function enrollmentRow(fixture: Fixture) {
  const [row] = await db
    .select()
    .from(enrollments)
    .where(and(eq(enrollments.userId, fixture.member.id), eq(enrollments.courseId, fixture.courseId)));
  return row!;
}

async function progressRows(fixture: Fixture) {
  return db.select().from(lessonProgress).where(eq(lessonProgress.userId, fixture.member.id));
}

async function attemptRows(fixture: Fixture) {
  return db
    .select()
    .from(quizAttempts)
    .where(eq(quizAttempts.userId, fixture.member.id))
    .orderBy(quizAttempts.createdAt);
}

async function snapshots(fixture: Fixture) {
  const enrollment = await enrollmentRow(fixture);
  return db
    .select()
    .from(enrollmentCycles)
    .where(eq(enrollmentCycles.enrollmentId, enrollment.id))
    .orderBy(enrollmentCycles.cycle);
}

async function gradeCourse(fixture: Fixture) {
  const page = await getGradesPage(fixture.member);
  return { page, course: page.courses.find((row) => row.id === fixture.courseId) };
}

// --- resetCourse: guards ----------------------------------------------------

describe("resetCourse — penjaga", () => {
  it("non-MEMBER role → 403 before anything else", async () => {
    await expect(
      resetCourse({ id: "x", role: "GUEST" as never, status: "ACTIVE" }, "not-a-uuid", CONFIRM),
    ).rejects.toBeInstanceOf(ForbiddenError);
  });

  it("non-UUID, unknown, not enrolled, unpublished → the same 404", async () => {
    const { fixture } = await finishedCourse("g404");
    const stranger = await newMember("g404s");
    for (const [actor, id] of [
      [fixture.member, "bukan-uuid"],
      [fixture.member, "00000000-0000-4000-8000-000000000000"],
      [stranger, fixture.courseId],
    ] as const) {
      await expect(resetCourse(actor, id, CONFIRM)).rejects.toThrow(
        new NotFoundError("Kursus tidak ditemukan."),
      );
    }
    await db.update(courses).set({ status: "ARCHIVED" }).where(eq(courses.id, fixture.courseId));
    await expect(resetCourse(fixture.member, fixture.courseId, CONFIRM)).rejects.toThrow(
      new NotFoundError("Kursus tidak ditemukan."),
    );
    expect((await enrollmentRow(fixture)).resetCount).toBe(0);
  });

  it("the body must be exactly { confirm: true } → ZodError (400)", async () => {
    const { fixture } = await finishedCourse("gzod");
    for (const body of [undefined, {}, { confirm: false }, { confirm: "true" }, { confirm: true, extra: 1 }]) {
      await expect(resetCourse(fixture.member, fixture.courseId, body)).rejects.toBeInstanceOf(ZodError);
    }
    expect(await snapshots(fixture)).toHaveLength(0);
  });

  it("an unfinished course → 409, nothing written", async () => {
    const fixture = await cycleCourse("gopen");
    await doLessonQuiz(fixture, 0, 2);
    await expect(resetCourse(fixture.member, fixture.courseId, CONFIRM)).rejects.toThrow(
      new ConflictError("Kursus ini belum selesai."),
    );
    expect(await snapshots(fixture)).toHaveLength(0);
    expect(await progressRows(fixture)).toHaveLength(1);
  });

  it("a second click (sequential) sees IN_PROGRESS → 409, reset_count stays 1", async () => {
    const { fixture } = await finishedCourse("gdbl");
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);
    await expect(resetCourse(fixture.member, fixture.courseId, CONFIRM)).rejects.toThrow(
      new ConflictError("Kursus ini belum selesai."),
    );
    expect((await enrollmentRow(fixture)).resetCount).toBe(1);
    expect(await snapshots(fixture)).toHaveLength(1);
  });

  it("a running attempt in the course → 409 (defensive: raw IN_PROGRESS row)", async () => {
    const { fixture } = await finishedCourse("grun");
    const enrollment = await enrollmentRow(fixture);
    // Unreachable through the services once a course is finished (every
    // quiz is done); a hand-made row proves the guard itself.
    await db.insert(quizAttempts).values({
      quizId: fixture.lessons[0]!.quizId,
      userId: fixture.member.id,
      enrollmentId: enrollment.id,
      attemptNumber: 99,
      status: "IN_PROGRESS",
      questionOrder: [],
      startedAt: new Date(),
      expiresAt: new Date(Date.now() + 600_000),
    });
    await expect(resetCourse(fixture.member, fixture.courseId, CONFIRM)).rejects.toThrow(
      new ConflictError(
        "Ada quiz yang masih berjalan di kursus ini. Selesaikan atau kumpulkan dulu, lalu ulangi kursus.",
      ),
    );
    expect(await snapshots(fixture)).toHaveLength(0);
  });

  it("a PENDING attempt report in the course → 409", async () => {
    const { fixture, final } = await finishedCourse("grep");
    await createAttemptReport(fixture.member, final, {
      category: "SUBMIT_ERROR",
      description: "Halaman berubah putih setelah menekan tombol kumpulkan.",
    });
    await expect(resetCourse(fixture.member, fixture.courseId, CONFIRM)).rejects.toThrow(
      new ConflictError(
        "Laporan quiz Anda di kursus ini masih ditinjau. Tunggu keputusannya, lalu ulangi kursus.",
      ),
    );
    expect(await snapshots(fixture)).toHaveLength(0);
  });
});

// --- resetCourse: success -----------------------------------------------------

describe("resetCourse — sukses", () => {
  it("freezes the snapshot from stored values, empties lesson_progress, restarts the enrollment, keeps every attempt", async () => {
    const { fixture } = await finishedCourse("ok");
    const before = await enrollmentRow(fixture);
    const attemptsBefore = await attemptRows(fixture);

    const result = await resetCourse(fixture.member, fixture.courseId, CONFIRM);
    expect(result).toEqual({
      courseId: fixture.courseId,
      cycle: 2,
      startHref: `/belajar/${fixture.courseSlug}/${fixture.lessons[0]!.slug}`,
    });

    const [snapshot, ...rest] = await snapshots(fixture);
    expect(rest).toHaveLength(0);
    expect(snapshot).toMatchObject({
      cycle: 1,
      lessonAveragePercent: "62.50",
      finalQuizScorePercent: "50.00",
      finalScorePercent: "57.50",
      status: "COMPLETED",
    });
    expect(snapshot!.completedAt?.toISOString()).toBe(before.completedAt?.toISOString());

    expect(await progressRows(fixture)).toHaveLength(0);

    const after = await enrollmentRow(fixture);
    expect(after).toMatchObject({
      resetCount: 1,
      status: "IN_PROGRESS",
      progressPercent: "0.00",
      finalScorePercent: null,
      completedAt: null,
      lastLessonId: null,
      totalSecondsSpent: before.totalSecondsSpent,
    });
    expect(after.enrolledAt.toISOString()).toBe(before.enrolledAt.toISOString());

    const attemptsAfter = await attemptRows(fixture);
    expect(attemptsAfter).toEqual(attemptsBefore);
    expect(attemptsAfter.every((row) => row.cycle === 1 && row.resetAt === null)).toBe(true);
  });

  it("the snapshot is frozen: changing the weights later rewrites nothing", async () => {
    const { fixture } = await finishedCourse("frz");
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);
    await setWeights(50, 50);
    try {
      expect((await snapshots(fixture))[0]!.finalScorePercent).toBe("57.50");
      const { course } = await gradeCourse(fixture);
      expect(course!.effectiveFrom?.finalScorePercent).toBe(58);
      expect(course!.history[0]!.finalScorePercent).toBe(58);
    } finally {
      await setWeights(60, 40);
    }
  });

  it("a third cycle: snapshots 1 and 2, newest first in history", async () => {
    const { fixture } = await finishedCourse("cyc3");
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);
    await doLessonQuiz(fixture, 0, 4);
    await doLessonQuiz(fixture, 1, 4);
    await doFinal(fixture, 4);
    const second = await resetCourse(fixture.member, fixture.courseId, CONFIRM);
    expect(second.cycle).toBe(3);
    const rows = await snapshots(fixture);
    expect(rows.map((row) => [row.cycle, row.finalScorePercent, row.status])).toEqual([
      [1, "57.50", "COMPLETED"],
      [2, "100.00", "PASSED"],
    ]);
    const { course } = await gradeCourse(fixture);
    expect(course!.cycle).toBe(3);
    expect(course!.history.map((row) => row.cycle)).toEqual([2, 1]);
    expect(course!.effectiveFrom).toMatchObject({ cycle: 2, badge: "lulus", finalScorePercent: 100 });
  });
});

// --- gates after the reset -----------------------------------------------------

describe("gerbang setelah reset", () => {
  it("lesson 1 opens ONCE, lesson 2 locked, Final locked; attempt_number keeps rising; cycle written", async () => {
    const { fixture } = await finishedCourse("gate");
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);

    await expect(
      startLessonQuiz(fixture.member, { lessonId: fixture.lessons[1]!.id }),
    ).rejects.toThrow(new ConflictError("Materi ini masih terkunci."));
    await expect(
      startFinalQuiz(fixture.member, { courseId: fixture.courseId }),
    ).rejects.toThrow(new ConflictError("Selesaikan semua materi untuk membuka Final Quiz."));

    const first = await startLessonQuiz(fixture.member, { lessonId: fixture.lessons[0]!.id });
    expect(first.created).toBe(true);
    const [row] = await db.select().from(quizAttempts).where(eq(quizAttempts.id, first.attemptId));
    expect(row).toMatchObject({ cycle: 2, attemptNumber: 2 });

    // Refresh mid-quiz continues the SAME attempt (QZ-08).
    expect(
      await startLessonQuiz(fixture.member, { lessonId: fixture.lessons[0]!.id }),
    ).toEqual({ attemptId: first.attemptId, created: false });

    await answerAttempt(fixture.member, first.attemptId, fixture.lessons[0]!.quizId, 1);
    await submitQuizAttempt(fixture.member, { attemptId: first.attemptId });
    await expect(
      startLessonQuiz(fixture.member, { lessonId: fixture.lessons[0]!.id }),
    ).rejects.toThrow(new ConflictError("Quiz ini sudah dikerjakan."));

    await doLessonQuiz(fixture, 1, 1);
    const final = await startFinalQuiz(fixture.member, { courseId: fixture.courseId });
    expect(final.created).toBe(true);
    await submitQuizAttempt(fixture.member, { attemptId: final.attemptId });
    await expect(
      startFinalQuiz(fixture.member, { courseId: fixture.courseId }),
    ).rejects.toThrow(new ConflictError("Final Quiz ini sudah dikerjakan."));

    // Nilai Akhir of cycle 2 lands on the enrollment (25 × 60% + 0 × 40%).
    expect(await enrollmentRow(fixture)).toMatchObject({
      status: "COMPLETED",
      finalScorePercent: "15.00",
    });
  });

  it("the progress page and Kursus Saya read the running cycle", async () => {
    const { fixture } = await finishedCourse("pg");
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);
    const progress = await getCourseProgressPage(fixture.member, fixture.courseSlug);
    if (progress.state !== "progres") throw new Error("expected progres");
    expect(progress).toMatchObject({
      badge: "belum-dimulai",
      completedLessonCount: 0,
      cycle: 2,
      restart: null,
      finalScorePercent: null,
    });
    expect(progress.lessons.map((lesson) => lesson.status)).toEqual(["belum-mulai", "terkunci"]);
    expect(progress.final?.status).toBe("terkunci");

    const myCourses = await getMyCoursesPage(fixture.member);
    const card = myCourses.courses.find((row) => row.id === fixture.courseId)!;
    expect(card).toMatchObject({
      cycle: 2,
      completedLessonCount: 0,
      previousCycle: { cycle: 1, finalScorePercent: 58 },
      continueHref: `/belajar/${fixture.courseSlug}/${fixture.lessons[0]!.slug}`,
    });
  });

  it("a finished course's progress page carries the restart numbers", async () => {
    const { fixture } = await finishedCourse("rs");
    const progress = await getCourseProgressPage(fixture.member, fixture.courseSlug);
    if (progress.state !== "progres") throw new Error("expected progres");
    expect(progress).toMatchObject({ cycle: 1, restart: { lessonQuizCount: 2 }, finalScorePercent: 58 });
  });
});

// --- QZ-19 admin reset inside a cycle ----------------------------------------------

describe("reset attempt admin per siklus", () => {
  it("cycle 2: an admin reset of a lesson quiz works although cycle 1's Final is live", async () => {
    const { fixture } = await finishedCourse("adm2");
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);
    const attempt = await doLessonQuiz(fixture, 0, 1);
    await resetAttemptManually(ADMIN, attempt, { reason: REASON });
    const redo = await startLessonQuiz(fixture.member, { lessonId: fixture.lessons[0]!.id });
    expect(redo.created).toBe(true);
  });

  it("one reset per quiz PER CYCLE: a cycle-1 reset does not block a cycle-2 reset; a second cycle-2 reset does", async () => {
    const fixture = await cycleCourse("adm1");
    const firstTry = await doLessonQuiz(fixture, 0, 1);
    await resetAttemptManually(ADMIN, firstTry, { reason: REASON });
    await doLessonQuiz(fixture, 0, 2);
    await doLessonQuiz(fixture, 1, 2);
    await doFinal(fixture, 2);
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);

    const cycle2 = await doLessonQuiz(fixture, 0, 3);
    await resetAttemptManually(ADMIN, cycle2, { reason: REASON });
    const cycle2Redo = await doLessonQuiz(fixture, 0, 3);
    await expect(
      resetAttemptManually(ADMIN, cycle2Redo, { reason: REASON }),
    ).rejects.toThrow(new ConflictError("Quiz ini sudah pernah direset."));
  });

  it("owner correction 1: resetCourse commits first → an admin reset of a cycle-1 attempt is 409 and cycle 2's lesson_progress stays intact", async () => {
    const { fixture, lesson1, final } = await finishedCourse("old");
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);
    await doLessonQuiz(fixture, 0, 4);
    const progressBefore = await progressRows(fixture);
    const enrollmentBefore = await enrollmentRow(fixture);

    for (const attemptId of [lesson1, final]) {
      await expect(
        resetAttemptManually(ADMIN, attemptId, { reason: REASON }),
      ).rejects.toThrow(new ConflictError("Attempt ini dari siklus sebelumnya."));
    }
    expect(await progressRows(fixture)).toEqual(progressBefore);
    expect(await enrollmentRow(fixture)).toEqual(enrollmentBefore);
    const old = await db.select().from(quizAttempts).where(eq(quizAttempts.id, lesson1));
    expect(old[0]!.resetAt).toBeNull();
  });

  it("a cycle-1 attempt can no longer be reported; the report page and the manual list show the running cycle only", async () => {
    const { fixture, lesson1 } = await finishedCourse("rpt");
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);
    await expect(
      createAttemptReport(fixture.member, lesson1, {
        category: "SUBMIT_ERROR",
        description: "Halaman berubah putih setelah menekan tombol kumpulkan.",
      }),
    ).rejects.toThrow(new ConflictError("Attempt ini dari siklus sebelumnya."));

    const page = await getAttemptReportPage(fixture.member, {
      kind: "LESSON",
      courseSlug: fixture.courseSlug,
      lessonSlug: fixture.lessons[0]!.slug,
    });
    expect(page).toEqual({
      redirect: `/belajar/${fixture.courseSlug}/${fixture.lessons[0]!.slug}/quiz`,
    });

    const [user] = await db.select({ email: users.email }).from(users).where(eq(users.id, fixture.member.id));
    const lookup = await findUserForManualReset(ADMIN, { email: user!.email });
    if (!lookup.found) throw new Error("expected the member");
    expect(lookup.quizzes).toEqual([]);
  });
});

// --- nilai berlaku -----------------------------------------------------------------

describe("nilai berlaku (keputusan no. 5)", () => {
  it("before any cycle-2 quiz → cycle 1's snapshot; after one quiz → cycle 2", async () => {
    const { fixture } = await finishedCourse("nb");
    await resetCourse(fixture.member, fixture.courseId, CONFIRM);

    const before = await gradeCourse(fixture);
    expect(before.page.hasRepeatedCourse).toBe(true);
    expect(before.course).toMatchObject({
      cycle: 2,
      badge: "sedang-berjalan",
      finalScorePercent: null,
      effectiveFrom: { cycle: 1, badge: "selesai", finalScorePercent: 58 },
    });
    expect(before.course!.lessons.map((row) => row.result)).toEqual([null]);
    expect(before.course!.history).toEqual([
      {
        cycle: 1,
        lessonAveragePercent: 63,
        finalQuizScorePercent: 50,
        finalScorePercent: 58,
        at: expect.any(String),
        rows: [
          { label: expect.stringMatching(/^1 · Materi satu/), scorePercent: 50, submittedAt: expect.any(String) },
          { label: expect.stringMatching(/^2 · Materi dua/), scorePercent: 75, submittedAt: expect.any(String) },
          { label: "Final Quiz", scorePercent: 50, submittedAt: expect.any(String) },
        ],
      },
    ]);
    const staffBefore = await getLearnerRecordForStaff(ADMIN, { userId: fixture.member.id });
    expect(staffBefore.courses[0]).toMatchObject({
      status: "COMPLETED",
      finalScore: 58,
      cycle: 2,
      effectiveCycle: 1,
    });

    await doLessonQuiz(fixture, 0, 4);
    const after = await gradeCourse(fixture);
    expect(after.course).toMatchObject({ cycle: 2, effectiveFrom: null, badge: "sedang-berjalan" });
    expect(after.course!.lessons[0]!.result?.scorePercent).toBe(100);
    expect(after.course!.history).toHaveLength(1);
    const staffAfter = await getLearnerRecordForStaff(ADMIN, { userId: fixture.member.id });
    expect(staffAfter.courses[0]).toMatchObject({
      status: "IN_PROGRESS",
      finalScore: null,
      cycle: 2,
      effectiveCycle: null,
    });
  });

  it("a course never reset: no intro, no history, cycle 1", async () => {
    const { fixture } = await finishedCourse("nb1");
    const { page, course } = await gradeCourse(fixture);
    expect(page.hasRepeatedCourse).toBe(false);
    expect(course).toMatchObject({ cycle: 1, effectiveFrom: null, history: [] });
  });
});
