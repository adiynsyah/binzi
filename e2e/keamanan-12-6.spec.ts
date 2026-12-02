// PRD §12.6 checklist items proven through the real HTTP surface (card A9
// §4). Each test names its V-number; the matrix in the A9 PR maps every
// V-01…V-10 to these tests, to older tests, or to the manual rehearsal.
//
// Everything is built through the real APIs (helpers shared with the
// layout specs); copy is neutral and token-tagged. No test signs in as a
// role that could change data it does not own.
import type { BrowserContext, Page } from "@playwright/test";

import {
  createEditorAdminContexts,
  createCourseViaApi,
  createLessonViaApi,
  createPublishedCourseViaApi,
  deleteCoursesInE2eDb,
  randomToken,
} from "./layout/helpers";
import {
  createRoleAccount,
  expect,
  newCollectedContext,
  signInViaApi,
  test,
  withE2eDb,
} from "./fixtures";

let editorContext: BrowserContext;
let adminContext: BrowserContext;
const courseIds: string[] = [];

test.beforeAll(async ({ browser }) => {
  ({ editorContext, adminContext } = await createEditorAdminContexts(browser));
});

test.afterAll(async () => {
  await editorContext.close();
  await adminContext.close();
  await deleteCoursesInE2eDb(courseIds);
});

/** Grading data that must never leave the server before submit (V-01). */
const GRADING_MARKERS = ["isCorrect", "is_correct", "explanation", "Pembahasan PG"];

function expectNoGradingData(text: string, label: string): void {
  for (const marker of GRADING_MARKERS) {
    expect.soft(text.includes(marker), `${label}: tanpa "${marker}"`).toBe(false);
  }
}

/** Published course (`lessons` materi) + a signed-in, enrolled MEMBER. */
async function enrolledMember(page: Page, label: string, lessons: number) {
  const member = await createRoleAccount(page.context().request, "MEMBER");
  await signInViaApi(page.context(), member);
  const title = `${randomToken("v")} ${label}`;
  const made = await createPublishedCourseViaApi(editorContext, adminContext, title, {
    lessons,
  });
  courseIds.push(made.courseId);
  const enroll = await page
    .context()
    .request.post(`/api/progress/courses/${made.courseId}/enroll`);
  expect(enroll.status(), await enroll.text()).toBe(201);
  return { ...made, title, member };
}

async function startLessonAttempt(context: BrowserContext, lessonId: string) {
  return context.request.post(`/api/quiz/lessons/${lessonId}/attempt`, { data: {} });
}

async function submitAttempt(context: BrowserContext, attemptId: string) {
  return context.request.post(`/api/quiz/attempts/${attemptId}/submit`, { data: {} });
}

/** Start + submit (no answers) a lesson quiz; returns the attempt id. */
async function completeLesson(context: BrowserContext, lessonId: string): Promise<string> {
  const started = await startLessonAttempt(context, lessonId);
  expect(started.status(), await started.text()).toBe(201);
  const attemptId = ((await started.json()) as { data: { attemptId: string } }).data
    .attemptId;
  const submitted = await submitAttempt(context, attemptId);
  expect(submitted.status(), await submitted.text()).toBe(200);
  return attemptId;
}

// ---------------------------------------------------------------- V-01

test("V-01: Final Quiz dan quiz materi — respons POST attempt, HTML, dan payload RSC tanpa kunci/pembahasan", async ({
  page,
}) => {
  const made = await enrolledMember(page, "kursus v01", 1);
  const context = page.context();

  // Lesson quiz: the start response body.
  const lessonStart = await startLessonAttempt(context, made.lessons[0]!.id);
  expect(lessonStart.status(), await lessonStart.text()).toBe(201);
  expectNoGradingData(await lessonStart.text(), "POST attempt quiz materi");
  const lessonAttemptId = ((await lessonStart.json()) as { data: { attemptId: string } })
    .data.attemptId;
  const lessonSubmit = await submitAttempt(context, lessonAttemptId);
  expect(lessonSubmit.status(), await lessonSubmit.text()).toBe(200);

  // Final: the start response body, then the RUNNING page as served HTML
  // and as the RSC payload a client navigation fetches.
  const finalStart = await context.request.post(
    `/api/quiz/courses/${made.courseId}/final-attempt`,
    { data: {} },
  );
  expect(finalStart.status(), await finalStart.text()).toBe(201);
  expectNoGradingData(await finalStart.text(), "POST final-attempt");

  const finalPath = `/belajar/${made.courseSlug}/final-quiz`;
  const html = await context.request.get(finalPath);
  expect(html.status()).toBe(200);
  const htmlText = await html.text();
  // Really the running state with real questions, not an error page.
  expect(htmlText).toContain("Soal 1 dari 10");
  expect(htmlText).toContain("Pertanyaan PG final");
  expectNoGradingData(htmlText, "HTML Final berjalan");

  const rsc = await context.request.get(finalPath, { headers: { RSC: "1" } });
  expect(rsc.status()).toBe(200);
  const rscText = await rsc.text();
  expect(rscText).toContain("Pertanyaan PG final");
  expectNoGradingData(rscText, "payload RSC Final berjalan");
});

// ---------------------------------------------------------------- V-03

test("V-03: quiz materi — attempt kedua lewat API setelah kumpul → 409", async ({ page }) => {
  const made = await enrolledMember(page, "kursus v03", 1);
  const lesson = made.lessons[0]!;
  await completeLesson(page.context(), lesson.id);

  const again = await startLessonAttempt(page.context(), lesson.id);
  expect(again.status(), await again.text()).toBe(409);
  const rows = await withE2eDb(
    (sql) => sql`
      select count(*)::int as n from quiz_attempts qa
      join users u on u.id = qa.user_id
      where u.email = ${made.member.email} and qa.quiz_id = ${lesson.quizId}
    `,
  );
  expect(rows[0]?.n, "tetap satu attempt").toBe(1);
});

// ---------------------------------------------------------------- V-05

test("V-05: attempt milik peserta lain — kumpulkan dan lapor → 404, data tidak berubah", async ({
  page,
  browser,
}) => {
  const made = await enrolledMember(page, "kursus v05", 1);
  const lesson = made.lessons[0]!;
  const started = await startLessonAttempt(page.context(), lesson.id);
  expect(started.status(), await started.text()).toBe(201);
  const attemptId = ((await started.json()) as { data: { attemptId: string } }).data
    .attemptId;

  const { context: outsider } = await newCollectedContext(browser);
  try {
    const other = await createRoleAccount(outsider.request, "MEMBER");
    await signInViaApi(outsider, other);
    // The outsider is enrolled in the same course: only ownership differs.
    const enroll = await outsider.request.post(
      `/api/progress/courses/${made.courseId}/enroll`,
    );
    expect(enroll.status(), await enroll.text()).toBe(201);

    // Submit someone else's RUNNING attempt → 404; it stays running.
    const foreignSubmit = await submitAttempt(outsider, attemptId);
    expect(foreignSubmit.status(), await foreignSubmit.text()).toBe(404);
    const statusOf = async () =>
      (
        await withE2eDb(
          (sql) => sql`select status from quiz_attempts where id = ${attemptId}`,
        )
      )[0]?.status;
    expect(await statusOf(), "attempt pemilik tetap berjalan").toBe("IN_PROGRESS");

    // The owner finishes; the outsider reports it → 404, no report row.
    const ownSubmit = await submitAttempt(page.context(), attemptId);
    expect(ownSubmit.status(), await ownSubmit.text()).toBe(200);
    const foreignReport = await outsider.request.post(
      `/api/quiz/attempts/${attemptId}/report`,
      { data: { category: "OTHER", description: "Cerita netral untuk tes V-05 e2e." } },
    );
    expect(foreignReport.status(), await foreignReport.text()).toBe(404);
    const reports = await withE2eDb(
      (sql) =>
        sql`select count(*)::int as n from quiz_attempt_reports where attempt_id = ${attemptId}`,
    );
    expect(reports[0]?.n, "tidak ada laporan").toBe(0);
  } finally {
    await outsider.close();
  }
});

// ---------------------------------------------------------------- V-06

test("V-06: materi 3 langsung saat materi 2 belum selesai → isi tidak dikirim, /open dan attempt 409", async ({
  page,
}) => {
  const made = await enrolledMember(page, "kursus v06", 3);
  const [l1, l2, l3] = made.lessons as [
    (typeof made.lessons)[0],
    (typeof made.lessons)[0],
    (typeof made.lessons)[0],
  ];
  await completeLesson(page.context(), l1.id);

  // Sanity: materi 2 is open (its content IS served).
  const open2 = await page.context().request.get(`/belajar/${made.courseSlug}/${l2.slug}`);
  expect(open2.status()).toBe(200);
  expect(await open2.text()).toContain(`Isi materi netral ${made.title} materi 2`);

  // Materi 3 straight by URL: locked, content never sent.
  const page3 = await page.context().request.get(`/belajar/${made.courseSlug}/${l3.slug}`);
  expect(page3.status()).toBe(200);
  const html3 = await page3.text();
  expect(html3).toContain("Materi ini belum terbuka");
  expect(html3).not.toContain(`Isi materi netral ${made.title} materi 3`);

  const open3 = await page.context().request.post(`/api/progress/lessons/${l3.id}/open`);
  expect(open3.status(), await open3.text()).toBe(409);
  const attempt3 = await startLessonAttempt(page.context(), l3.id);
  expect(attempt3.status(), await attempt3.text()).toBe(409);
});

// ---------------------------------------------------------------- V-08

test("V-08: node iframe/video lewat API isi materi dan deskripsi → 400, DB tidak berubah", async () => {
  const t = randomToken("v08");
  const courseId = await createCourseViaApi(editorContext, { title: `${t} kursus v08` });
  courseIds.push(courseId);
  const lessonId = await createLessonViaApi(editorContext, courseId, `${t} materi v08`);

  const forbiddenDocs = [
    {
      label: "iframe",
      doc: {
        type: "doc",
        content: [{ type: "iframe", attrs: { src: "https://example.com/embed" } }],
      },
    },
    {
      label: "video",
      doc: {
        type: "doc",
        content: [{ type: "video", attrs: { src: "https://example.com/v.mp4" } }],
      },
    },
    {
      label: "youtube",
      doc: {
        type: "doc",
        content: [{ type: "youtube", attrs: { src: "https://www.youtube.com/watch?v=x" } }],
      },
    },
  ];

  for (const { label, doc } of forbiddenDocs) {
    const lesson = await editorContext.request.patch(
      `/api/cms/courses/${courseId}/lessons/${lessonId}`,
      { data: { content: doc } },
    );
    expect.soft(lesson.status(), `isi materi node ${label}`).toBe(400);
    const description = await editorContext.request.put(
      `/api/cms/courses/${courseId}/description`,
      { data: { description: doc } },
    );
    expect.soft(description.status(), `deskripsi node ${label}`).toBe(400);
  }

  const rows = await withE2eDb(
    (sql) => sql`
      select c.description::text as description, l.content::text as content
      from courses c join lessons l on l.course_id = c.id
      where c.id = ${courseId} and l.id = ${lessonId}
    `,
  );
  for (const column of ["description", "content"] as const) {
    const value = rows[0]?.[column] ?? "";
    expect(value, `${column} tanpa node terlarang`).not.toMatch(/iframe|"video"|youtube/);
  }
});
