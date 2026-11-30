// Card S5-06 E2E (max 3 tests — CI budget): (1) search → detail →
// deactivate → sign-in refused → reactivate (ADMIN + MEMBER); (2) role
// change by a Super admin (unverified target: staff radios disabled;
// verified target: Member → Ahli gizi, old session dead, next sign-in
// lands on /cms; own detail has no actions); (3) ADMIN against another
// ADMIN (no actions + rank sentence; API 403; own sessions → 409).
//
// Root spec → chromium project only. The e2e database is shared by every
// spec: rows are always found through a UNIQUE email in the search box,
// and filter numbers / totals are never asserted (STATUS 9 Nov no. 9).
// Widths: list 1280/768/360, detail 1280/360, both dialogs 1280/360,
// /masuk (deactivated) 1280/360 — no horizontal scroll (40-char no-space
// name included); at 360 the filter links, list cards, detail actions,
// role radios (their <label>), and dialog buttons are ≥ 44 × 44.
// Screenshots (E2E_SCREENSHOT_DIR): 13 files, taken AFTER the data each
// one shows has changed (STATUS 21 Nov no. 9).
import type { BrowserContext, Locator, Page } from "@playwright/test";

import {
  createRoleAccount,
  expect,
  newCollectedContext,
  randomPassword,
  signInViaApi,
  signUpViaApi,
  test,
  uniqueEmail,
  waitForCaptchaArmed,
  withE2eDb,
} from "./fixtures";
import {
  LONG_NAME,
  createEditorAdminContexts,
  createPublishedCourseViaApi,
  deleteCoursesInE2eDb,
  expectNoHorizontalScroll,
  expectTouchTarget,
  maybeScreenshot,
  randomToken,
} from "./layout/helpers";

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

const SUSPEND_REASON = "Penyalahgunaan akun menurut laporan tim, dicek ulang besok.";
const REACTIVATE_REASON = "Sudah dicek ulang, akun dibuka kembali.";
const ROLE_REASON = "Ahli gizi kedua untuk konten kantor.";
const WRONG_COPY = "Email atau password salah. Periksa kembali dan coba lagi.";

// ---------------------------------------------------------------- helpers

async function userIdOf(email: string): Promise<string> {
  const rows = await withE2eDb((sql) => sql`select id from users where email = ${email}`);
  const id = rows[0]?.id as string | undefined;
  if (!id) throw new Error(`no user for ${email}`);
  return id;
}

/** The answer/submit API pattern of belajar-nilai.spec.ts (local copy). */
async function completeLessonViaApi(
  context: BrowserContext,
  lessonId: string,
  quizId: string,
  correct: number,
): Promise<void> {
  const started = await context.request.post(`/api/quiz/lessons/${lessonId}/attempt`, { data: {} });
  expect(started.status(), await started.text()).toBe(201);
  const attemptId = ((await started.json()) as { data: { attemptId: string } }).data.attemptId;
  const keys = await withE2eDb(
    (sql) => sql`
      select q.id as question_id, qo.id as option_id
      from questions q join question_options qo on qo.question_id = q.id
      where q.quiz_id = ${quizId} and qo.is_correct
      order by q.order_index asc
    `,
  );
  for (const key of keys.slice(0, correct)) {
    const saved = await context.request.put(
      `/api/quiz/attempts/${attemptId}/answers/${key.question_id as string}`,
      { data: { optionId: key.option_id } },
    );
    expect(saved.status(), await saved.text()).toBe(200);
  }
  const submitted = await context.request.post(`/api/quiz/attempts/${attemptId}/submit`, { data: {} });
  expect(submitted.status(), await submitted.text()).toBe(200);
}

/** Searches the list for one unique email; returns the single visible row. */
async function searchOne(page: Page, email: string): Promise<Locator> {
  await page.goto("/cms/pengguna");
  const box = page.getByLabel("Cari pengguna");
  await box.fill(email);
  await box.press("Enter");
  await expect(page).toHaveURL(new RegExp(`\\?q=${encodeURIComponent(email).replace(/[.+]/g, "\\$&")}`));
  const rows = page.locator("table tbody tr");
  await expect(rows).toHaveCount(1);
  return rows.first();
}

async function atWidths(
  page: Page,
  widths: readonly number[],
  name: string,
  projectName: string,
  check?: (width: number) => Promise<void>,
): Promise<void> {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 900 });
    await expectNoHorizontalScroll(page, `${name}-${width}`);
    if (check) await check(width);
    await maybeScreenshot(page, `${name}-${width}`, projectName);
  }
  await page.setViewportSize({ width: 1280, height: 900 });
}

async function signInViaUi(page: Page, email: string, password: string): Promise<void> {
  await page.getByLabel("Email").fill(email);
  await page.locator("#login-password").fill(password);
  const submit = page.getByRole("button", { name: "Masuk", exact: true });
  await waitForCaptchaArmed(submit);
  await submit.click();
}

const dialogButtons = (page: Page) => page.getByRole("dialog").getByRole("button");

/** The sheet scrolls by itself: its own content must not overflow sideways
 *  (a 40-character no-space name in the title once did, at 360). */
async function expectDialogNoSideScroll(page: Page, label: string): Promise<void> {
  const { scrollWidth, clientWidth } = await page.getByRole("dialog").evaluate((element) => ({
    scrollWidth: element.scrollWidth,
    clientWidth: element.clientWidth,
  }));
  expect(scrollWidth, `${label}: dialog scrollWidth ${scrollWidth} <= ${clientWidth}`).toBeLessThanOrEqual(clientWidth);
}

/** A tall dialog scrolls inside itself; shoot it from its top. */
async function dialogScreenshot(page: Page, name: string, projectName: string): Promise<void> {
  await page.getByRole("dialog").evaluate((element) => {
    element.scrollTop = 0;
  });
  await maybeScreenshot(page, name, projectName);
}

// ------------------------------------------------------------------ tests

test("1. cari → detail → nonaktifkan → masuk ditolak → aktifkan kembali", async ({ page, browser }, testInfo) => {
  const project = testInfo.project.name;

  // MEMBER with a 40-character no-space name, one token course, lesson 1 done.
  const { context: memberContext } = await newCollectedContext(browser);
  const member = await createRoleAccount(memberContext.request, "MEMBER", { name: LONG_NAME });
  await signInViaApi(memberContext, member);
  const title = `${randomToken("usr")} kursus pengguna`;
  const course = await createPublishedCourseViaApi(editorContext, adminContext, title, { lessons: 2 });
  courseIds.push(course.courseId);
  const enroll = await memberContext.request.post(`/api/progress/courses/${course.courseId}/enroll`);
  expect(enroll.status(), await enroll.text()).toBe(201);
  await completeLessonViaApi(memberContext, course.lessons[0]!.id, course.lessons[0]!.quizId, 7);
  const memberPage = await memberContext.newPage();

  // The ADMIN (this page) — its own account.
  const admin = await createRoleAccount(page.context().request, "ADMIN");
  await signInViaApi(page.context(), admin);

  try {
    await page.setViewportSize({ width: 1280, height: 900 });
    const row = await searchOne(page, member.email);
    await expect(row.getByText(member.email, { exact: true })).toBeVisible();
    await row.getByRole("link", { name: LONG_NAME }).click();
    await expect(page.getByRole("heading", { level: 1, name: LONG_NAME })).toBeVisible();

    const progress = page.getByRole("region", { name: "Progress kursus" });
    await expect(progress.getByText(title, { exact: true })).toBeVisible();
    const quizTable = page.getByRole("region", { name: "Nilai quiz" }).getByRole("table");
    const firstRow = quizTable.getByRole("row").filter({ hasText: `${title} · Materi 1` });
    await expect(firstRow.getByRole("cell").nth(1)).toHaveText("70");
    await expect(firstRow.getByRole("link", { name: "Reset…" })).toHaveAttribute(
      "href",
      `/cms/reset-attempt/baru?email=${encodeURIComponent(member.email)}`,
    );
    await expect(page.getByText("Hanya Super admin", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Ubah peran" })).toHaveCount(0);

    // Nonaktifkan dialog at 1280 and 360; submitted at 360.
    const suspendButton = page.getByRole("button", { name: "Nonaktifkan", exact: true });
    await suspendButton.click();
    await expect(page.getByRole("heading", { name: `Nonaktifkan ${LONG_NAME}?` })).toBeVisible();
    await expect(page.getByText("Tidak bisa masuk, dan langsung keluar dari 1 perangkat", { exact: true })).toBeVisible();
    await dialogScreenshot(page, "pengguna-nonaktifkan-1280", project);
    await page.getByRole("dialog").getByRole("button", { name: "Batal" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.setViewportSize({ width: 360, height: 800 });
    await expectNoHorizontalScroll(page, "pengguna-detail-360-sebelum");
    for (const name of ["Keluarkan dari semua perangkat", "Nonaktifkan"]) {
      await expectTouchTarget(page.getByRole("button", { name, exact: true }), `aksi ${name} 360`);
    }
    await suspendButton.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expectNoHorizontalScroll(page, "pengguna-nonaktifkan-360");
    await expectDialogNoSideScroll(page, "pengguna-nonaktifkan-360");
    for (const button of await dialogButtons(page).all()) {
      await expectTouchTarget(button, `dialog nonaktifkan: ${await button.textContent()}`);
    }
    await page.getByRole("dialog").getByRole("button", { name: "Nonaktifkan" }).click();
    await expect(page.getByRole("dialog").getByText("Isi alasan untuk melanjutkan.", { exact: true })).toBeVisible();
    await dialogScreenshot(page, "pengguna-nonaktifkan-360", project);
    await page.getByRole("dialog").getByLabel(/Alasan/).fill(SUSPEND_REASON);
    await page.getByRole("dialog").getByRole("button", { name: "Nonaktifkan" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await page.setViewportSize({ width: 1280, height: 900 });

    await expect(page.getByText("Akun dinonaktifkan.", { exact: true })).toBeVisible();
    await expect(page.getByRole("button", { name: "Aktifkan kembali" })).toBeVisible();
    const history = page.getByRole("region", { name: "Riwayat admin" });
    await expect(history.getByText("Dinonaktifkan", { exact: true })).toBeVisible();
    await expect(history.getByText(SUSPEND_REASON, { exact: true })).toBeVisible();
    await expect(page.locator("h1 + span").getByText("Nonaktif", { exact: true })).toBeVisible();

    // MEMBER: the old session is gone; sign-in refused with 25d.
    await memberPage.goto("/belajar");
    await expect(memberPage).toHaveURL(/\/masuk/);
    await memberPage.goto("/masuk");
    for (const width of [1280, 360]) {
      await memberPage.setViewportSize({ width, height: 900 });
      await signInViaUi(memberPage, member.email, member.password);
      const banner = memberPage.getByRole("alert").filter({ hasText: "dinonaktifkan" });
      await expect(banner.getByText("Akun ini sedang dinonaktifkan.", { exact: true })).toBeVisible();
      await expect(
        banner.getByText(
          "Progress dan nilai Anda tetap aman. Bila menurut Anda ini keliru, hubungi pengelola BINZI.",
          { exact: true },
        ),
      ).toBeVisible();
      await expectNoHorizontalScroll(memberPage, `masuk-nonaktif-${width}`);
      await maybeScreenshot(memberPage, `masuk-nonaktif-${width}`, project);
    }
    await signInViaUi(memberPage, member.email, `Salah-${randomPassword()}`);
    await expect(memberPage.getByRole("alert").filter({ hasText: "password salah" })).toContainText(WRONG_COPY);

    // ADMIN: reactivate → the MEMBER can sign in again.
    await page.getByRole("button", { name: "Aktifkan kembali" }).click();
    await page.getByRole("dialog").getByLabel(/Alasan/).fill(REACTIVATE_REASON);
    await page.getByRole("dialog").getByRole("button", { name: "Aktifkan kembali" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText("Akun diaktifkan kembali.", { exact: true })).toBeVisible();
    await expect(history.getByText("Diaktifkan kembali", { exact: true })).toBeVisible();
    await signInViaApi(memberContext, member);

    // Screenshots after every change: detail, then the list.
    await page.reload();
    await expect(page.getByRole("heading", { level: 1, name: LONG_NAME })).toBeVisible();
    await atWidths(page, [1280, 768, 360], "pengguna-detail", project, async (width) => {
      if (width !== 360) return;
      // Owner review 2: < 640 the quiz rows stack; nothing hides behind a
      // sideways scroll inside the box.
      const section = page.getByRole("region", { name: "Nilai quiz" });
      const wrapper = section.locator("table").locator("..");
      const { scrollWidth, clientWidth } = await wrapper.evaluate((element) => ({
        scrollWidth: element.scrollWidth,
        clientWidth: element.clientWidth,
      }));
      expect(scrollWidth, `nilai quiz 360: scrollWidth ${scrollWidth} <= ${clientWidth}`).toBeLessThanOrEqual(clientWidth);
      // Each row spans the box (a grid row inside display:table collapses
      // to min-content and stacks every word — caught in review).
      for (const row of await section.locator("tbody tr").all()) {
        const rowBox = (await row.boundingBox())!;
        expect(rowBox.width, "nilai quiz 360: row spans the box").toBeGreaterThanOrEqual(clientWidth - 1);
      }
      const box = (await section.boundingBox())!;
      const reset = (await section.getByRole("link", { name: "Reset…" }).boundingBox())!;
      expect(reset.x, "Reset… left edge inside the section").toBeGreaterThanOrEqual(box.x);
      expect(reset.x + reset.width, "Reset… right edge inside the section").toBeLessThanOrEqual(box.x + box.width);
    });

    await searchOne(page, member.email);
    await atWidths(page, [1280, 768, 360], "pengguna-daftar", project, async (width) => {
      const nav = page.getByRole("navigation", { name: "Saring pengguna" });
      if (width === 768) {
        // Owner review 3: Urut has its own row below 1024 — all five
        // filters fit at 768.
        const links = nav.getByRole("link");
        await expect(links).toHaveCount(5);
        for (const link of await links.all()) {
          await expect(link, `saringan 768 ${await link.textContent()}`).toBeInViewport({ ratio: 1 });
        }
      }
      if (width !== 360) return;
      for (const link of await nav.getByRole("link").all()) {
        await expectTouchTarget(link, `saringan ${await link.textContent()}`);
      }
      const card = page.getByRole("link", { name: `${LONG_NAME}, Member, Aktif` });
      await expect(card).toBeVisible();
      await expectTouchTarget(card, "kartu pengguna 360");
    });
  } finally {
    await memberContext.close();
  }
});

test("2. ubah peran oleh Super admin", async ({ page, browser }, testInfo) => {
  const project = testInfo.project.name;
  const superAdmin = await createRoleAccount(page.context().request, "SUPER_ADMIN");
  await signInViaApi(page.context(), superAdmin);

  const { context: targetContext } = await newCollectedContext(browser);
  const target = await createRoleAccount(targetContext.request, "MEMBER", { name: "Sari Netral Uji" });
  await signInViaApi(targetContext, target);

  const unverified = { name: "Bagas Belum Verifikasi", email: uniqueEmail("unverified"), password: randomPassword() };
  await signUpViaApi(page.context().request, unverified);

  try {
    // Unverified target: staff radios disabled + the reason line.
    await page.goto(`/cms/pengguna/${await userIdOf(unverified.email)}`);
    await page.getByRole("button", { name: "Ubah peran" }).click();
    const radios = page.getByRole("dialog").getByRole("radio");
    await expect(radios).toHaveCount(4);
    await expect(radios.nth(0)).toBeEnabled();
    for (const index of [1, 2, 3]) await expect(radios.nth(index)).toBeDisabled();
    await expect(
      page.getByText("Email Bagas belum terverifikasi — peran staf bisa diberikan setelah ia memverifikasi email.", {
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("dialog").getByRole("button", { name: "Batal" }).click();

    // Verified target: Member → Ahli gizi.
    const row = await searchOne(page, target.email);
    await row.getByRole("link", { name: "Sari Netral Uji" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Sari Netral Uji" })).toBeVisible();
    const openRole = page.getByRole("button", { name: "Ubah peran" });
    await page.setViewportSize({ width: 1280, height: 800 });
    await openRole.click();
    const dialog = page.getByRole("dialog");
    // Owner review 4: the sticky footer keeps the submit button visible at
    // 1280×800 without scrolling the dialog.
    await expect(dialog.getByRole("button", { name: "Jadikan Member" })).toBeInViewport({ ratio: 1 });
    await dialog.locator("label").filter({ hasText: "Ahli gizi" }).click();
    await expect(
      dialog.getByText(
        "Setelah disimpan: Sari keluar dari semua perangkat dan harus masuk lagi. Sesi staf berlaku 8 jam, bukan 30 hari.",
        { exact: true },
      ),
    ).toBeVisible();
    await dialog.getByLabel(/Alasan/).fill(ROLE_REASON);
    await dialogScreenshot(page, "pengguna-ubah-peran-1280", project);
    await page.setViewportSize({ width: 360, height: 800 });
    await expectNoHorizontalScroll(page, "pengguna-ubah-peran-360");
    await expectDialogNoSideScroll(page, "pengguna-ubah-peran-360");
    for (const label of await dialog.locator("label").filter({ has: page.getByRole("radio") }).all()) {
      await expectTouchTarget(label, `radio peran ${await label.textContent()}`);
    }
    for (const button of await dialogButtons(page).all()) {
      await expectTouchTarget(button, `dialog ubah peran: ${await button.textContent()}`);
    }
    await dialogScreenshot(page, "pengguna-ubah-peran-360", project);
    await page.setViewportSize({ width: 1280, height: 900 });
    await dialog.getByRole("button", { name: "Jadikan Ahli gizi" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByText("Peran diubah.", { exact: true })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Riwayat admin" }).getByText("Peran diubah: Member → Ahli gizi", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Ahli gizi", { exact: true }).first()).toBeVisible();

    // The target's old session is dead; the next sign-in lands on /cms (Q44).
    const stale = await targetContext.request.get("/api/cms/ping");
    expect(stale.status()).toBe(401);
    const targetPage = await targetContext.newPage();
    await targetPage.goto("/belajar");
    await expect(targetPage).toHaveURL(/\/masuk/);
    await targetPage.goto("/masuk");
    await signInViaUi(targetPage, target.email, target.password);
    await expect(targetPage).toHaveURL(/\/cms$/);

    // Own detail: no actions, "Ini akun Anda.".
    await page.goto(`/cms/pengguna/${await userIdOf(superAdmin.email)}`);
    await expect(page.getByText("Ini akun Anda. Ubah nama dan password lewat Profil.", { exact: true })).toBeVisible();
    for (const name of ["Ubah peran", "Nonaktifkan", "Keluarkan dari semua perangkat", "Aktifkan kembali"]) {
      await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
    }
    await maybeScreenshot(page, "pengguna-detail-diri-1280", project);
  } finally {
    await targetContext.close();
  }
});

test("3. ADMIN terhadap ADMIN", async ({ page }) => {
  const admin = await createRoleAccount(page.context().request, "ADMIN");
  await signInViaApi(page.context(), admin);
  const otherAdmin = await createRoleAccount(page.context().request, "ADMIN", { name: "Admin Lain Netral" });
  const otherId = await userIdOf(otherAdmin.email);

  await page.goto(`/cms/pengguna/${otherId}`);
  await expect(page.getByRole("heading", { level: 1, name: "Admin Lain Netral" })).toBeVisible();
  await expect(
    page.getByText("Akun Admin dan Super admin hanya bisa ditindak Super admin.", { exact: true }),
  ).toBeVisible();
  for (const name of ["Ubah peran", "Nonaktifkan", "Keluarkan dari semua perangkat", "Aktifkan kembali"]) {
    await expect(page.getByRole("button", { name, exact: true })).toHaveCount(0);
  }

  const status = await page.context().request.post(`/api/cms/users/${otherId}/status`, {
    data: { status: "SUSPENDED", reason: "Mencoba menonaktifkan sesama admin." },
  });
  expect(status.status(), await status.text()).toBe(403);
  const own = await page.context().request.delete(`/api/cms/users/${await userIdOf(admin.email)}/sessions`);
  expect(own.status(), await own.text()).toBe(409);
});
