// Integration tests for getLearnerRecordForStaff (card S5-06 §5) over
// PGlite — the recovery harness: committed migrations, real course/lesson
// services to build rows, the real attempt + progress services to produce
// attempts, and A7's real manual reset. The database is shared; every test
// builds its own members and course (STATUS 22 Nov no. 1).
import { fileURLToPath } from "node:url";

import { PGlite } from "@electric-sql/pglite";
import { and, eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

import type { Db } from "@/db/client";
import * as schema from "@/db/schema";
import {
  courses,
  enrollments,
  lessonProgress,
  questionOptions,
  questions,
  quizAttempts,
  quizzes,
  users,
} from "@/db/schema";
import { ForbiddenError } from "@/lib/errors";
import { createCourse } from "@/modules/course/service";
import { createLesson } from "@/modules/lesson/service";
import { enrollInCourse } from "@/modules/progress/service";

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

import { resetAttemptManually } from "@/modules/recovery/service";

import {
  getLearnerRecordForStaff,
  saveQuizAnswer,
  startFinalQuiz,
  startLessonQuiz,
  submitQuizAttempt,
} from "./service";

vi.setConfig({ testTimeout: 120_000, hookTimeout: 120_000 });

type Actor = {
  id: string;
  role: "MEMBER" | "EDITOR" | "ADMIN" | "SUPER_ADMIN";
  status: "ACTIVE";
};

let pglite: PGlite;
let db: Db;

const EDITOR: Actor = { id: "u-lr-editor", role: "EDITOR", status: "ACTIVE" };
const ADMIN: Actor = { id: "u-lr-admin", role: "ADMIN", status: "ACTIVE" };

beforeAll(async () => {
  pglite = new PGlite();
  const pgliteDb = drizzle(pglite, { schema });
  await migrate(pgliteDb, {
    migrationsFolder: fileURLToPath(new URL("../../db/migrations", import.meta.url)),
  });
  db = pgliteDb as unknown as Db;
  dbHolder.current = pgliteDb;
  await db.insert(users).values([
    { id: EDITOR.id, name: "Editor Rekap", email: "lr-editor@example.com", emailVerified: true, role: "EDITOR" },
    { id: ADMIN.id, name: "Admin Rekap", email: "lr-admin@example.com", emailVerified: true, role: "ADMIN" },
  ]);
  for (const [key, value] of [
    ["score.lesson_weight", 60],
    ["score.final_weight", 40],
  ] as const) {
    await pglite.query(
      `insert into system_settings (key, value) values ($1, $2::jsonb)
       on conflict (key) do update set value = excluded.value`,
      [key, JSON.stringify(value)],
    );
  }
});

afterAll(async () => {
  await pglite.close();
});

let counter = 0;
function nextToken(prefix: string): string {
  counter += 1;
  return `${prefix}-${counter}`;
}

async function newMember(prefix: string): Promise<Actor> {
  const token = nextToken(prefix);
  const id = `u-lr-${token}`;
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

type Fixture = {
  courseId: string;
  courseTitle: string;
  finalQuizId: string;
  lessons: { id: string; quizId: string }[];
};

/** PUBLISHED sequential course: two lessons (4-question quizzes, no
 *  video) + a 4-question Final; the given members enrolled. */
async function course(prefix: string, members: Actor[]): Promise<Fixture> {
  const token = nextToken(prefix);
  const created = await createCourse(EDITOR, {
    title: `Kursus ${token}`,
    slug: `kursus-${token}`,
    level: "BEGINNER",
    summary: "Ringkasan netral untuk tes.",
  });
  const lessonRows = [
    await createLesson(EDITOR, created.id, { title: `Materi satu ${token}` }),
    await createLesson(EDITOR, created.id, { title: `Materi dua ${token}` }),
  ];
  for (const lesson of lessonRows) await fillQuiz(lesson.quizId, 4);
  const [row] = await db
    .select({ finalQuizId: courses.finalQuizId })
    .from(courses)
    .where(eq(courses.id, created.id));
  await fillQuiz(row!.finalQuizId!, 4);
  await db.update(courses).set({ status: "PUBLISHED" }).where(eq(courses.id, created.id));
  for (const member of members) await enrollInCourse(member, created.id);
  return {
    courseId: created.id,
    courseTitle: created.title,
    finalQuizId: row!.finalQuizId!,
    lessons: lessonRows.map((lesson) => ({ id: lesson.id, quizId: lesson.quizId })),
  };
}

async function answer(member: Actor, attemptId: string, quizId: string, correct: number) {
  const keys = await db
    .select({ questionId: questions.id, optionId: questionOptions.id })
    .from(questionOptions)
    .innerJoin(questions, eq(questionOptions.questionId, questions.id))
    .where(and(eq(questions.quizId, quizId), eq(questionOptions.isCorrect, true)))
    .orderBy(questions.orderIndex);
  for (const key of keys.slice(0, correct)) {
    await saveQuizAnswer(member, { attemptId, ...key });
  }
}

async function doLesson(member: Actor, fixture: Fixture, index: number, correct: number) {
  const lesson = fixture.lessons[index]!;
  const { attemptId } = await startLessonQuiz(member, { lessonId: lesson.id });
  await answer(member, attemptId, lesson.quizId, correct);
  await submitQuizAttempt(member, { attemptId });
  return attemptId;
}

async function doFinal(member: Actor, fixture: Fixture, correct: number) {
  const { attemptId } = await startFinalQuiz(member, { courseId: fixture.courseId });
  await answer(member, attemptId, fixture.finalQuizId, correct);
  await submitQuizAttempt(member, { attemptId });
  return attemptId;
}

const rowsOf = (dto: Awaited<ReturnType<typeof getLearnerRecordForStaff>>) =>
  dto.quizRows.map((row) => [row.label, row.score, row.state, row.resettable]);

describe("getLearnerRecordForStaff", () => {
  it("ADMIN+ only — MEMBER/EDITOR → 403 before parse", async () => {
    const member = await newMember("role");
    for (const actor of [member, EDITOR]) {
      await expect(getLearnerRecordForStaff(actor, { bogus: true })).rejects.toBeInstanceOf(
        ForbiddenError,
      );
    }
    await expect(
      getLearnerRecordForStaff({ ...ADMIN, role: "SUPER_ADMIN" }, { userId: member.id }),
    ).resolves.toEqual({ courses: [], quizRows: [] });
  });

  it("two participants in the same course: the DTO carries only the target's data; locked/not-started states", async () => {
    const target = await newMember("tgt");
    const other = await newMember("oth");
    const fresh = await newMember("frs");
    const fixture = await course("two", [target, other, fresh]);
    await doLesson(target, fixture, 0, 2); // 50
    await doLesson(other, fixture, 0, 3); // 75
    await doLesson(other, fixture, 1, 1); // 25

    const mine = await getLearnerRecordForStaff(ADMIN, { userId: target.id });
    expect(mine.courses).toEqual([
      { title: fixture.courseTitle, status: "IN_PROGRESS", lessonCount: 2, completedLessons: 1, finalScore: null, cycle: 1, effectiveCycle: null },
    ]);
    expect(rowsOf(mine)).toEqual([
      [`${fixture.courseTitle} · Materi 1`, 50, "done", true],
      [`${fixture.courseTitle} · Materi 2`, null, "not-started", false],
      [`Final Quiz · ${fixture.courseTitle}`, null, "locked", false],
    ]);

    const theirs = await getLearnerRecordForStaff(ADMIN, { userId: other.id });
    expect(rowsOf(theirs).map((row) => row[1])).toEqual([75, 25, null]);
    expect(rowsOf(theirs)[2]?.[2]).toBe("not-started");

    // Nothing done yet: lesson 2 is locked (sequential).
    const none = await getLearnerRecordForStaff(ADMIN, { userId: fresh.id });
    expect(rowsOf(none).map((row) => row[2])).toEqual(["not-started", "locked", "locked"]);
  });

  it("an IN_PROGRESS attempt is not resettable and not a grade", async () => {
    const member = await newMember("inp");
    const fixture = await course("inp", [member]);
    await startLessonQuiz(member, { lessonId: fixture.lessons[0]!.id });
    const dto = await getLearnerRecordForStaff(ADMIN, { userId: member.id });
    expect(rowsOf(dto)[0]).toEqual([`${fixture.courseTitle} · Materi 1`, null, "not-started", false]);
  });

  it("Final comes from the LIVE attempt (reset_at ignored); floors quiz scores, rounds Nilai Akhir", async () => {
    const member = await newMember("fin");
    const fixture = await course("fin", [member]);
    await doLesson(member, fixture, 0, 4);
    await doLesson(member, fixture, 1, 4);
    const firstFinal = await doFinal(member, fixture, 1); // 25

    await resetAttemptManually(ADMIN, firstFinal, { reason: "Gangguan saat Final, dibuka ulang." });
    const afterReset = await getLearnerRecordForStaff(ADMIN, { userId: member.id });
    expect(rowsOf(afterReset)[2]).toEqual([`Final Quiz · ${fixture.courseTitle}`, null, "not-started", false]);

    const secondFinal = await doFinal(member, fixture, 3); // 75
    const retaken = await getLearnerRecordForStaff(ADMIN, { userId: member.id });
    expect(rowsOf(retaken)[2]).toEqual([`Final Quiz · ${fixture.courseTitle}`, 75, "done", true]);

    // 69,5 everywhere: quiz scores floor to 69, Nilai Akhir rounds to 70.
    await db
      .update(lessonProgress)
      .set({ quizScorePercent: "69.50" })
      .where(and(eq(lessonProgress.userId, member.id), eq(lessonProgress.lessonId, fixture.lessons[0]!.id)));
    await db.update(quizAttempts).set({ scorePercent: "69.50" }).where(eq(quizAttempts.id, secondFinal));
    await db
      .update(enrollments)
      .set({ status: "PASSED", finalScorePercent: "69.50" })
      .where(and(eq(enrollments.userId, member.id), eq(enrollments.courseId, fixture.courseId)));
    const rounded = await getLearnerRecordForStaff(ADMIN, { userId: member.id });
    expect(rowsOf(rounded).map((row) => row[1])).toEqual([69, 100, 69]);
    expect(rounded.courses[0]).toMatchObject({ status: "PASSED", completedLessons: 2, finalScore: 70 });
  });
});
