// Layout sweep 360 / 768 / 1280 (card A9 §5): every page of the RBAC matrix
// (src/lib/rbac.ts) plus the public and participant pages, each with the
// role that really uses it.
//
// Per page:
// - no sideways scroll (soft — every page reports; a failure is RED);
// - touch targets MEASURED for every non-inline control inside <main> and
//   REPORTED (annotation + "[sweep-touch]" log line), never asserted here —
//   owner decision A9 Q4: the hard 44px assertions stay at 360 in
//   touch-targets.spec.ts (explicit list) so this broad heuristic cannot
//   turn red on judgement calls;
// - a full-page screenshot when E2E_SCREENSHOT_DIR is set.
//
// Runs in the w360 / w768 / w1280 projects (w700 skips: not a card width).
// Guest pages already sweep in no-horizontal-scroll.spec.ts (GUEST_PAGES)
// and are not repeated; /kursus/{slug} is added here. /masuk/lanjut is
// excluded (it only redirects, nothing renders); /dev/ui is dev-only.
import type { BrowserContext, Page, TestInfo } from "@playwright/test";

import {
  createRoleAccount,
  expect,
  signInViaApi,
  test,
  withE2eDb,
} from "../fixtures";
import {
  TOUCH_MIN_BOUND,
  createCourseViaApi,
  createEditorAdminContexts,
  createLessonViaApi,
  createPublishedCourseViaApi,
  deleteCoursesInE2eDb,
  expectNoHorizontalScroll,
  maybeScreenshot,
  randomToken,
  waitStableForMeasure,
  widthSpecOf,
  workerCoverImageId,
} from "./helpers";

const SWEEP_WIDTHS = [360, 768, 1280];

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

test.beforeEach(async ({}, testInfo) => {
  test.skip(
    !SWEEP_WIDTHS.includes(widthSpecOf(testInfo.project.name).viewport.width),
    "kartu A9 §5: 360 / 768 / 1280",
  );
});

type SmallTarget = { label: string; width: number; height: number };

/** Every visible, non-inline control in <main> smaller than 44px. */
async function smallTargets(page: Page): Promise<SmallTarget[]> {
  return page.evaluate((bound) => {
    const main = document.querySelector("main");
    if (!main) return [];
    const selector = [
      "a[href]",
      "button",
      "select",
      "summary",
      '[role="button"]',
      '[role="tab"]',
      '[role="switch"]',
      "label:has(> input[type=radio])",
      "label:has(> input[type=checkbox])",
    ].join(",");
    const found: { label: string; width: number; height: number }[] = [];
    for (const el of Array.from(main.querySelectorAll<HTMLElement>(selector))) {
      const style = getComputedStyle(el);
      // Inline links inside running text are excluded by the card (§14.1).
      if (style.display === "inline") continue;
      if (style.visibility === "hidden") continue;
      const rect = el.getBoundingClientRect();
      // Not rendered, or visually hidden (sr-only 1×1).
      if (rect.width <= 1 || rect.height <= 1) continue;
      if (rect.width >= bound && rect.height >= bound) continue;
      const text = (el.getAttribute("aria-label") ?? el.textContent ?? "")
        .trim()
        .replace(/\s+/g, " ")
        .slice(0, 40);
      found.push({
        label: `${el.tagName.toLowerCase()} "${text}"`,
        width: Math.round(rect.width * 10) / 10,
        height: Math.round(rect.height * 10) / 10,
      });
    }
    return found;
  }, TOUCH_MIN_BOUND);
}

/** One page of the sweep: wait, no-scroll (soft), touch report, screenshot. */
async function sweepPage(
  page: Page,
  testInfo: TestInfo,
  role: string,
  label: string,
  path: string,
): Promise<void> {
  await test.step(`${role} ${label}`, async () => {
    const response = await page.goto(path);
    expect.soft(response?.status(), `${role} ${label}: status`).toBeLessThan(400);
    await expect(page.locator("main").first()).toBeVisible();
    // Streaming pages render their h1 after the shell — wait when one comes.
    await page
      .getByRole("heading", { level: 1 })
      .first()
      .waitFor({ state: "visible", timeout: 5_000 })
      .catch(() => undefined);
    await waitStableForMeasure(page);
    const name = `${role} ${label} @${testInfo.project.name}`;
    await expectNoHorizontalScroll(page, name, true);
    const small = await smallTargets(page);
    for (const target of small) {
      const line = `${name}: ${target.label} ${target.width}×${target.height}`;
      console.log(`[sweep-touch] ${line}`);
      testInfo.annotations.push({ type: "sweep-touch", description: line });
    }
    await maybeScreenshot(page, `sweep-${role}-${label}`, testInfo.project.name);
  });
}

async function userIdOf(email: string): Promise<string> {
  const rows = await withE2eDb((sql) => sql`select id from users where email = ${email}`);
  const id = rows[0]?.id as string | undefined;
  expect(id, `user id ${email}`).toBeTruthy();
  return id!;
}

/** Start + submit (no answers) a lesson quiz; returns the attempt id. */
async function completeLesson(context: BrowserContext, lessonId: string): Promise<string> {
  const started = await context.request.post(`/api/quiz/lessons/${lessonId}/attempt`, {
    data: {},
  });
  expect(started.status(), await started.text()).toBe(201);
  const attemptId = ((await started.json()) as { data: { attemptId: string } }).data
    .attemptId;
  const submitted = await context.request.post(`/api/quiz/attempts/${attemptId}/submit`, {
    data: {},
  });
  expect(submitted.status(), await submitted.text()).toBe(200);
  return attemptId;
}

/**
 * The participant + staff pages share one data set: a published 2-lesson
 * course; the member enrolled, both lesson quizzes submitted, lesson 1's
 * attempt REPORTED (→ pending report page, 26b, "Lihat laporan"), lesson
 * 2's not (→ report form, "Reset…").
 */
test("peserta + ADMIN: halaman belajar, profil, laporan, pengguna, reset attempt", async (
  { page, request },
  testInfo,
) => {
  test.slow();
  const t = randomToken("sw");
  const course = await createPublishedCourseViaApi(
    editorContext,
    adminContext,
    `${t} Kursus Sweep`,
    { lessons: 2 },
  );
  courseIds.push(course.courseId);
  const [l1, l2] = course.lessons as [
    (typeof course.lessons)[0],
    (typeof course.lessons)[0],
  ];

  const member = await createRoleAccount(page.context().request, "MEMBER");
  await signInViaApi(page.context(), member);
  const enroll = await page
    .context()
    .request.post(`/api/progress/courses/${course.courseId}/enroll`);
  expect(enroll.status(), await enroll.text()).toBe(201);
  const attempt1 = await completeLesson(page.context(), l1.id);
  await completeLesson(page.context(), l2.id);
  const report = await page.context().request.post(
    `/api/quiz/attempts/${attempt1}/report`,
    { data: { category: "OTHER", description: "Cerita netral untuk sweep tata letak e2e." } },
  );
  expect(report.status(), await report.text()).toBe(201);
  const reportNumber = ((await report.json()) as { data: { number: number } }).data.number;

  const base = `/belajar/${course.courseSlug}`;
  const memberPages: [string, string][] = [
    ["belajar", "/belajar"],
    ["kursus-saya", "/belajar/kursus-saya"],
    ["nilai", "/belajar/nilai"],
    ["profil", "/profil"],
    ["kursus-progres", base],
    ["materi-1", `${base}/${course.firstLessonSlug}`],
    ["quiz-1-hasil", `${base}/${course.firstLessonSlug}/quiz`],
    ["laporan-menunggu", `${base}/${course.firstLessonSlug}/quiz/laporan`],
    ["laporan-form", `${base}/${l2.slug}/quiz/laporan`],
    ["final-quiz", `${base}/final-quiz`],
    ["kursus-publik", `/kursus/${course.courseSlug}`],
  ];
  for (const [label, path] of memberPages) {
    await sweepPage(page, testInfo, "member", label, path);
  }

  const memberId = await userIdOf(member.email);
  await page.context().clearCookies();
  const admin = await createRoleAccount(request, "ADMIN");
  await signInViaApi(page.context(), admin);
  const adminPages: [string, string][] = [
    ["cms-kategori", "/cms/kategori"],
    ["cms-pengguna", "/cms/pengguna"],
    ["cms-pengguna-detail", `/cms/pengguna/${memberId}`],
    ["cms-reset-attempt", "/cms/reset-attempt"],
    ["cms-reset-attempt-baru", "/cms/reset-attempt/baru"],
    ["cms-reset-attempt-tinjau", `/cms/reset-attempt/${reportNumber}`],
  ];
  for (const [label, path] of adminPages) {
    await sweepPage(page, testInfo, "admin", label, path);
  }
});

test("EDITOR + SUPER_ADMIN: halaman CMS konten, kursus, quiz, media, sistem", async (
  { page, request },
  testInfo,
) => {
  test.slow();
  const editor = await createRoleAccount(request, "EDITOR");
  await signInViaApi(page.context(), editor);
  // The media library is never empty: the worker's cover image.
  await workerCoverImageId(page.context());
  const t = randomToken("sc");
  const courseId = await createCourseViaApi(page.context(), { title: `${t} Kursus Sweep CMS` });
  courseIds.push(courseId);
  const lessonId = await createLessonViaApi(page.context(), courseId, `${t} Materi Sweep`);
  const quizId = (
    await withE2eDb((sql) => sql`select quiz_id from lessons where id = ${lessonId}`)
  )[0]!.quiz_id as string;

  const editorPages: [string, string][] = [
    ["cms", "/cms"],
    ["cms-konten", "/cms/konten"],
    ["cms-artikel", "/cms/artikel"],
    ["cms-kursus", "/cms/kursus"],
    ["cms-kursus-builder", `/cms/kursus/${courseId}`],
    ["cms-kursus-deskripsi", `/cms/kursus/${courseId}/deskripsi`],
    ["cms-kursus-materi", `/cms/kursus/${courseId}/materi/${lessonId}`],
    ["cms-quiz", "/cms/quiz"],
    ["cms-quiz-editor", `/cms/quiz/${quizId}`],
    ["cms-media", "/cms/media"],
  ];
  for (const [label, path] of editorPages) {
    await sweepPage(page, testInfo, "editor", label, path);
  }

  await page.context().clearCookies();
  const superAdmin = await createRoleAccount(request, "SUPER_ADMIN");
  await signInViaApi(page.context(), superAdmin);
  for (const [label, path] of [
    ["cms-pengaturan", "/cms/pengaturan"],
    ["cms-audit-log", "/cms/audit-log"],
  ] as const) {
    await sweepPage(page, testInfo, "superadmin", label, path);
  }
});
