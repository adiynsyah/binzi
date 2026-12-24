// Shared learner-side API arcs for E2E specs (card S5-07: extracted from
// belajar-kursus-saya.spec.ts so the restart spec reuses the SAME quiz
// arcs instead of a third local copy). Answers are chosen from the E2E
// database's key — test-only knowledge, never sent by a real client.
import type { BrowserContext } from "@playwright/test";
import { expect } from "@playwright/test";

import { withE2eDb } from "./fixtures";

export type DbOption = {
  question_id: string;
  option_id: string;
  is_correct: boolean;
};

/** This quiz's (question, option) pairs from the E2E database. */
export async function optionsFromDb(quizId: string): Promise<DbOption[]> {
  return withE2eDb(
    (sql) => sql`
      select q.id as question_id, qo.id as option_id, qo.is_correct as is_correct
      from questions q
      join question_options qo on qo.question_id = q.id
      where q.quiz_id = ${quizId}
      order by q.order_index asc, qo.order_index asc
    `,
  );
}

/** Answers `correct + wrong` questions through the API (7/0 → 70). */
export async function answerViaApi(
  context: BrowserContext,
  attemptId: string,
  quizId: string,
  correct: number,
  wrong: number,
): Promise<void> {
  const byQuestion = new Map<string, DbOption[]>();
  for (const row of await optionsFromDb(quizId)) {
    byQuestion.set(row.question_id, [
      ...(byQuestion.get(row.question_id) ?? []),
      row,
    ]);
  }
  const questions = [...byQuestion.entries()];
  for (const [index, [questionId, options]] of questions.entries()) {
    const wanted =
      index < correct ? true : index < correct + wrong ? false : null;
    if (wanted === null) continue;
    const option = options.find((row) => row.is_correct === wanted);
    expect(
      option,
      `question ${index + 1} has an ${wanted} option`,
    ).toBeTruthy();
    const response = await context.request.put(
      `/api/quiz/attempts/${attemptId}/answers/${questionId}`,
      { data: { optionId: option!.option_id } },
    );
    expect(response.status(), await response.text()).toBe(200);
  }
}

/** The full lesson-quiz arc via the API: start → answer → submit;
 *  returns the attempt id. */
export async function completeLessonViaApi(
  context: BrowserContext,
  lessonId: string,
  quizId: string,
  correct: number,
): Promise<string> {
  const started = await context.request.post(
    `/api/quiz/lessons/${lessonId}/attempt`,
    { data: {} },
  );
  expect(started.status(), await started.text()).toBe(201);
  const attemptId = ((await started.json()) as { data: { attemptId: string } })
    .data.attemptId;
  await answerViaApi(context, attemptId, quizId, correct, 0);
  const submitted = await context.request.post(
    `/api/quiz/attempts/${attemptId}/submit`,
    { data: {} },
  );
  expect(submitted.status(), await submitted.text()).toBe(200);
  return attemptId;
}

/** The full Final arc via the API: start → answer → submit; returns
 *  the attempt id. */
export async function completeFinalViaApi(
  context: BrowserContext,
  courseId: string,
  quizId: string,
  correct: number,
): Promise<string> {
  const started = await context.request.post(
    `/api/quiz/courses/${courseId}/final-attempt`,
    { data: {} },
  );
  expect(started.status(), await started.text()).toBe(201);
  const attemptId = ((await started.json()) as { data: { attemptId: string } })
    .data.attemptId;
  await answerViaApi(context, attemptId, quizId, correct, 0);
  const submitted = await context.request.post(
    `/api/quiz/attempts/${attemptId}/submit`,
    { data: {} },
  );
  expect(submitted.status(), await submitted.text()).toBe(200);
  return attemptId;
}
