// "Ulangi kursus" (card S5-07 §9 e2e): (1) the participant arc — finish a
// course through the API, the 7k block, the 16a sheet at 360 (checkbox
// REQUIRED there too, owner P1) and the modal at 1280, the reset, Kursus
// Saya's banner + cycle card, lesson 1 open / lesson 2 locked, lesson quiz
// 1 workable ONCE in cycle 2, Nilai Saya with cycle 2 + cycle 1's history;
// screenshots 360/1280 and axe on every new surface. (2) the lock
// orderings on REAL Postgres (PGlite in the integration tests serializes
// transactions): a course reset waits on the enrollment lock and then
// sees the committed state (409), and a staff reset of a cycle-1 attempt
// decides on the reset_count its enrollment LOCK returned (owner
// correction 1) — both with a test-held transaction as the "other side".
//
// Root spec → chromium project only. Token-titled courses, cleaned up
// through deleteCoursesInE2eDb.
import AxeBuilder from "@axe-core/playwright";
import type { BrowserContext, Page, TestInfo } from "@playwright/test";
import { expect } from "@playwright/test";

import {
  createEditorAdminContexts,
  createPublishedCourseViaApi,
  deleteCoursesInE2eDb,
  expectNoHorizontalScroll,
  maybeScreenshot,
  randomToken,
} from "./layout/helpers";
import { createRoleAccount, signInViaApi, test, withE2eDb } from "./fixtures";
import { completeFinalViaApi, completeLessonViaApi } from "./learn-helpers";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] as const;

let editorContext: BrowserContext;
let adminContext: BrowserContext;
const courseIds: string[] = [];

test.beforeAll(async ({ browser }) => {
  ({ editorContext, adminContext } = await createEditorAdminContexts(browser));
});

test.afterAll(async () => {
  await editorContext.close();
  await adminContext.close();
  // enrollment_cycles rows reference enrollments (on delete restrict).
  await withE2eDb(
    (sql) => sql`
      delete from enrollment_cycles where enrollment_id in (
        select id from enrollments where course_id = any(${courseIds}::uuid[])
      )
    `,
  );
  await deleteCoursesInE2eDb(courseIds);
});

/** Let every running CSS animation finish (the Dialog fades/slides in for
 *  200ms) — axe and screenshots must read the settled colors, not a
 *  half-transparent frame. */
async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(document.getAnimations().map((animation) => animation.finished)),
  );
}

async function expectAxeClean(page: Page, label: string, testInfo: TestInfo) {
  await settleAnimations(page);
  const results = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze();
  const serious = results.violations.filter(
    (violation) => violation.impact === "serious" || violation.impact === "critical",
  );
  if (results.violations.length > 0) {
    await testInfo.attach(`axe-${label}`, {
      body: JSON.stringify(results.violations, null, 2),
      contentType: "application/json",
    });
  }
  expect(serious, `${label}: serious/critical`).toEqual([]);
}

/** A published two-lesson course the member has FINISHED (lessons 7/10 and
 *  5/10, Final 8/10 → Nilai Akhir 68, PASSED). */
async function finishedCourse(context: BrowserContext, prefix: string) {
  const title = `${randomToken(prefix)} Kursus Netral`;
  const course = await createPublishedCourseViaApi(editorContext, adminContext, title, {
    lessons: 2,
  });
  courseIds.push(course.courseId);
  const enroll = await context.request.post(`/api/progress/courses/${course.courseId}/enroll`);
  expect(enroll.status(), await enroll.text()).toBe(201);
  const lesson1Attempt = await completeLessonViaApi(
    context,
    course.lessons[0]!.id,
    course.lessons[0]!.quizId,
    7,
  );
  await completeLessonViaApi(context, course.lessons[1]!.id, course.lessons[1]!.quizId, 5);
  const finalAttempt = await completeFinalViaApi(
    context,
    course.courseId,
    course.finalQuizId,
    8,
  );
  return { ...course, title, lesson1Attempt, finalAttempt };
}

/**
 * Hold the member's enrollment row FOR UPDATE in a test transaction while
 * `fire` runs, apply `change` inside it, wait until the request is
 * observably BLOCKED on a lock (or already answered — the mutation case),
 * then commit. Returns the request's response.
 */
async function whileEnrollmentLocked<T>(
  courseId: string,
  email: string,
  change: string,
  fire: () => Promise<T>,
): Promise<T> {
  return withE2eDb(async (sql) => {
    let response!: Promise<T>;
    await sql.begin(async (tx) => {
      const rows = await tx`
        select e.id from enrollments e join users u on u.id = e.user_id
        where e.course_id = ${courseId} and u.email = ${email}
        for update of e
      `;
      const enrollmentId = rows[0]!.id as string;
      await tx.unsafe(`update enrollments set ${change} where id = $1`, [enrollmentId]);
      let settled = false;
      response = fire().finally(() => {
        settled = true;
      });
      // Wait for a backend blocked on a lock — or for the response itself
      // (a mutated guard that never waits answers right away).
      const deadline = Date.now() + 15_000;
      for (;;) {
        if (settled) break;
        const waiting = await withE2eDb(
          (probe) => probe`
            select count(*)::int as n from pg_stat_activity
            where datname = current_database() and wait_event_type = 'Lock'
          `,
        );
        if ((waiting[0]!.n as number) > 0) break;
        if (Date.now() > deadline) throw new Error("request never reached the lock");
        await new Promise((resolve) => setTimeout(resolve, 100));
      }
    });
    return response;
  });
}

// ------------------------------------------------------------------ tests

test("1. ulangi kursus: 7k → sheet 360 → modal 1280 → Kursus Saya → materi → Nilai Saya", async ({
  page,
}, testInfo) => {
  const member = await createRoleAccount(page.context().request, "MEMBER");
  await signInViaApi(page.context(), member);
  const course = await finishedCourse(page.context(), "uk");

  // --- 360: the 7k block + the 16a sheet (checkbox required, P1), cancel.
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`/belajar/${course.courseSlug}`);
  const block = page.getByRole("region", { name: "Ulangi kursus ini" });
  await expect(block).toContainText(
    "Progress materi kembali ke nol dan semua quiz terbuka lagi — masing-masing tetap satu kesempatan.",
  );
  await expect(block).toContainText("Nilai siklus 1 tetap tersimpan di Nilai Saya sebagai riwayat.");
  await expectNoHorizontalScroll(page, "progres-selesai-360");
  await page.setViewportSize({ width: 768, height: 800 });
  await expectNoHorizontalScroll(page, "progres-selesai-768");
  await maybeScreenshot(page, "ulangi-progres-768", testInfo.project.name);
  await page.setViewportSize({ width: 360, height: 800 });
  await block.getByRole("button", { name: "Ulangi kursus" }).click();
  const sheet = page.getByRole("dialog", { name: "Ulangi kursus ini?" });
  await expect(sheet).toContainText("Nilai Akhir 68 akan digantikan nilai siklus baru.");
  await expect(sheet.getByRole("button", { name: "Ya, ulangi kursus" })).toBeDisabled();
  await settleAnimations(page);
  await maybeScreenshot(page, "ulangi-sheet-360", testInfo.project.name);
  await expectAxeClean(page, "sheet-360", testInfo);
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();

  // --- 1280: the modal; required checkbox, then the reset.
  await page.setViewportSize({ width: 1280, height: 800 });
  await block.getByRole("button", { name: "Ulangi kursus" }).click();
  const dialog = page.getByRole("dialog", { name: `Ulangi “${course.title}”?` });
  await expect(dialog).toContainText("Progress 2 materi kembali ke nol");
  await expect(dialog).toContainText("2 quiz materi dan Final Quiz");
  await expect(dialog).toContainText("termasuk bila nilainya lebih rendah dari 68.");
  const confirm = dialog.getByRole("button", { name: "Ya, ulangi kursus" });
  await expect(confirm).toBeDisabled();
  await settleAnimations(page);
  await maybeScreenshot(page, "ulangi-dialog-1280", testInfo.project.name);
  await expectAxeClean(page, "dialog-1280", testInfo);
  await dialog
    .getByRole("checkbox", { name: "Saya mengerti nilai yang tampil akan digantikan siklus baru." })
    .check();
  await expect(confirm).toBeEnabled();
  await confirm.click();

  // --- Kursus Saya: banner + cycle card.
  await expect(page).toHaveURL(`/belajar/kursus-saya?direset=${course.courseId}`);
  await expect(page.getByRole("status")).toContainText(
    "Kursus direset. Anda sekarang di siklus ke-2 — mulai lagi dari Materi 1.",
  );
  const card = page.locator("article", {
    has: page.getByRole("heading", { level: 2, name: course.title, exact: true }),
  });
  await expect(card.getByText("Siklus ke-2", { exact: true })).toBeVisible();
  await expect(card).toContainText(/0\/2 materi/i);
  await expect(card).toContainText("Siklus 1 · Nilai Akhir 68 — tersimpan di Nilai Saya");
  await expect(card.getByRole("link", { name: "Lihat riwayat nilai" })).toHaveAttribute(
    "href",
    "/belajar/nilai",
  );
  await expectAxeClean(page, "kursus-saya-1280", testInfo);
  await maybeScreenshot(page, "ulangi-kursus-saya-1280", testInfo.project.name);
  for (const width of [360, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await expectNoHorizontalScroll(page, `kursus-saya-${width}`);
    await maybeScreenshot(page, `ulangi-kursus-saya-${width}`, testInfo.project.name);
  }
  await page.setViewportSize({ width: 1280, height: 800 });

  // --- Lesson 1 open, lesson 2 locked again.
  await card.getByRole("link", { name: "Mulai Materi 1" }).click();
  await expect(page).toHaveURL(`/belajar/${course.courseSlug}/${course.lessons[0]!.slug}`);
  await page.goto(`/belajar/${course.courseSlug}/${course.lessons[1]!.slug}`);
  await expect(
    page.getByRole("heading", { level: 3, name: "Materi ini belum terbuka" }),
  ).toBeVisible();

  // --- Lesson quiz 1 workable ONCE in cycle 2 (6/10 → 60).
  await completeLessonViaApi(page.context(), course.lessons[0]!.id, course.lessons[0]!.quizId, 6);
  const again = await page.context().request.post(
    `/api/quiz/lessons/${course.lessons[0]!.id}/attempt`,
    { data: {} },
  );
  expect(again.status(), await again.text()).toBe(409);

  // --- Nilai Saya: cycle 2 is the valid one now, cycle 1 in the history.
  await page.goto("/belajar/nilai");
  await expect(page.getByText("Nilai berlaku selalu dari siklus terakhir")).toBeVisible();
  const grades = page.getByRole("region", { name: course.title, exact: true });
  await expect(grades.getByText("Siklus ke-2", { exact: true })).toBeVisible();
  await expect(grades).toContainText("diulang 1×");
  await expect(grades).toContainText(/Materi \/ Quiz · siklus ke-2/i);
  const history = grades.getByRole("region", { name: "Riwayat siklus sebelumnya" });
  await expect(history).toContainText("Siklus 1 · rata quiz 60 · Final 80");
  const toggle = history.getByRole("button", { name: `Lihat rincian siklus 1 · ${course.title}` });
  await expect(toggle).toHaveAttribute("aria-expanded", "false");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  await expect(history).toContainText("Final Quiz");
  await expectAxeClean(page, "nilai-1280", testInfo);
  await maybeScreenshot(page, "ulangi-nilai-1280", testInfo.project.name);
  for (const width of [360, 768]) {
    await page.setViewportSize({ width, height: 800 });
    await expectNoHorizontalScroll(page, `nilai-${width}`);
    await expectAxeClean(page, `nilai-${width}`, testInfo);
    await maybeScreenshot(page, `ulangi-nilai-${width}`, testInfo.project.name);
  }
});

test("2. kunci di Postgres asli: reset menunggu kunci enrollment; reset admin siklus lama ditolak setelah kunci", async ({
  page,
}) => {
  const member = await createRoleAccount(page.context().request, "MEMBER");
  await signInViaApi(page.context(), member);

  // (a) Parallel double click → exactly one 200 and one 409.
  const a = await finishedCourse(page.context(), "ukd");
  const both = await Promise.all(
    [0, 1].map(() =>
      page.context().request.post(`/api/progress/courses/${a.courseId}/reset`, {
        data: { confirm: true },
      }),
    ),
  );
  expect(both.map((response) => response.status()).sort()).toEqual([200, 409]);
  const counts = await withE2eDb(
    (sql) => sql`
      select e.reset_count, (select count(*)::int from enrollment_cycles c where c.enrollment_id = e.id) as snapshots
      from enrollments e join users u on u.id = e.user_id
      where e.course_id = ${a.courseId} and u.email = ${member.email}
    `,
  );
  expect(counts[0]).toMatchObject({ reset_count: 1, snapshots: 1 });

  // (b) A reset arriving while another transaction holds the enrollment
  // and flips it back to IN_PROGRESS: it WAITS, then sees the committed
  // status → 409 (without FOR UPDATE it would read the old COMPLETED).
  const b = await finishedCourse(page.context(), "ukl");
  const waited = await whileEnrollmentLocked(
    b.courseId,
    member.email,
    "status = 'IN_PROGRESS', reset_count = reset_count + 1",
    () =>
      page.context().request.post(`/api/progress/courses/${b.courseId}/reset`, {
        data: { confirm: true },
      }),
  );
  expect(waited.status(), await waited.text()).toBe(409);
  expect(((await waited.json()) as { error: { message: string } }).error.message).toBe(
    "Kursus ini belum selesai.",
  );

  // (c) Owner correction 1: a staff reset of cycle 1's FINAL attempt while
  // a course reset holds the enrollment. The guard compares with the
  // reset_count the enrollment LOCK returns (after the commit) → 409; a
  // value read before the lock would still say cycle 1 and reset it (the
  // Final path has no other guard that could mask that — a lesson attempt
  // would still be refused by the live-Final rule).
  const c = await finishedCourse(page.context(), "ukc");
  const staff = await whileEnrollmentLocked(
    c.courseId,
    member.email,
    "reset_count = reset_count + 1",
    () =>
      adminContext.request.post(`/api/cms/reset-attempt/attempts/${c.finalAttempt}/reset`, {
        data: { reason: "Catatan sistem mendukung reset ini." },
      }),
  );
  expect(staff.status(), await staff.text()).toBe(409);
  expect(((await staff.json()) as { error: { message: string } }).error.message).toBe(
    "Attempt ini dari siklus sebelumnya.",
  );
  const attempt = await withE2eDb(
    (sql) => sql`select reset_at from quiz_attempts where id = ${c.finalAttempt}`,
  );
  expect(attempt[0]!.reset_at).toBeNull();
  // (d) Owner review of PR 185: a quiz START that read cycle 1 from its
  // (unlocked) context, then waits on the enrollment while a course reset
  // commits. insertAttemptInTx re-checks the cycle on the row it locked
  // FOR SHARE → 409, and no IN_PROGRESS attempt of the closed cycle is
  // left behind. (A course where lesson 1 is still open in cycle 1 is the
  // smallest setup that reaches the insert; the held transaction plays
  // the committing reset.)
  const dTitle = `${randomToken("uks")} Kursus Netral`;
  const d = await createPublishedCourseViaApi(editorContext, adminContext, dTitle, {
    lessons: 2,
  });
  courseIds.push(d.courseId);
  const enrolled = await page.context().request.post(
    `/api/progress/courses/${d.courseId}/enroll`,
  );
  expect(enrolled.status(), await enrolled.text()).toBe(201);
  const start = await whileEnrollmentLocked(
    d.courseId,
    member.email,
    "reset_count = reset_count + 1",
    () =>
      page.context().request.post(`/api/quiz/lessons/${d.lessons[0]!.id}/attempt`, {
        data: {},
      }),
  );
  expect(start.status(), await start.text()).toBe(409);
  expect(((await start.json()) as { error: { message: string } }).error.message).toBe(
    "Kursus ini baru saja diulang. Muat ulang halaman.",
  );
  const orphans = await withE2eDb(
    (sql) => sql`
      select count(*)::int as n from quiz_attempts a join users u on u.id = a.user_id
      where u.email = ${member.email} and a.quiz_id = ${d.lessons[0]!.quizId}
    `,
  );
  expect(orphans[0]!.n).toBe(0);
});
