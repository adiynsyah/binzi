// axe-core WCAG 2.1 A/AA (card A-19b §6) — runs in w360 and w1280 (config
// testIgnore). The nine card pages (6 guest + /belajar + /cms + the 403)
// are scanned per width, plus the open menu/drawer states at w360, with
// ALL rules active (no disableRules; the only `exclude`s are the Turnstile
// container — cross-origin Cloudflare iframe — and the decorative hero
// illustration, see runAxe). Everything serious/critical
// fails the suite: the color-contrast findings A-19b had to excuse (small
// `text-primary`/white-on-primary ≈ 3.8:1 and `text-text-subtle` micro
// text ≈ 3.6–3.8:1, both under the 4.5:1 AA bar) were fixed by the C-07
// token change, so KNOWN_CONTRAST_FINDINGS below is empty. The exception
// mechanism stays for the future: every entry is asserted to still fire,
// and any NEW serious/critical violation (contrast included, on any
// element) fails immediately.
import AxeBuilder from "@axe-core/playwright";
import type { BrowserContext, Page } from "@playwright/test";
import type { TestInfo } from "@playwright/test";

import {
  createRoleAccount,
  expect,
  expectNoCspViolations,
  newCollectedContext,
  signInViaApi,
  test,
  withE2eDb,
} from "../fixtures";
import {
  GUEST_PAGES,
  TURNSTILE_CONTAINER,
  attachVideoInE2eDb,
  createCourseViaApi,
  createEditorAdminContexts,
  createPublishableCourseViaApi,
  createPublishedCourseViaApi,
  deleteCoursesInE2eDb,
  openAccountDrawer,
  openCmsDrawer,
  openGuestMenu,
  stubYouTube,
  widthSpecOf,
} from "./helpers";

const AXE_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] as const;

/** One known finding: the axe target selector (verbatim from analyze()). */
type KnownFinding = readonly [target: string, note: string];

/**
 * Exception list for KNOWN serious color-contrast findings, keyed
 * `"${axeLabel} @${projectName}"` — empty since C-07 closed every A-19b
 * finding. To add an entry, capture its axe target verbatim from
 * analyze(); the stale-entry assertion below then keeps the list honest:
 * an entry whose finding no longer fires fails the suite until it is
 * pruned.
 */
const KNOWN_CONTRAST_FINDINGS: Readonly<
  Record<string, readonly KnownFinding[]>
> = {};

/** Violation digest for logs/attachments (id, impact, targets count). */
function digest(
  violations: Awaited<ReturnType<typeof runAxe>>,
): string {
  return violations
    .map((v) => `${v.impact} ${v.id} (${v.nodes.length} node)`)
    .join(", ");
}

async function runAxe(page: Page) {
  const results = await new AxeBuilder({ page })
    .withTags([...AXE_TAGS])
    .exclude(TURNSTILE_CONTAINER)
    // Card A9 §2.2: the Beranda hero illustration is decorative
    // (aria-hidden) and animates continuously, so the background behind
    // its tiny labels changes per frame and color-contrast flakes (CI run
    // 44986808308, `.…_milkLabel`). Text inside a purely decorative image
    // is exempt from WCAG 1.4.3 ("incidental"). Excluded by its stable
    // data attribute — never by a hashed CSS-module class name.
    .exclude("[data-hero-illustration]")
    .analyze();
  return results.violations;
}

/**
 * Asserts: (a) every known color-contrast finding still fires (stale
 * entries fail — prune the table when the token chore lands), and (b) no
 * serious/critical violation exists OUTSIDE the known list (new findings,
 * including contrast on other elements, stay red). Moderate/minor are
 * attached to the report and logged for the PR listing.
 */
async function expectAxeClean(
  page: Page,
  label: string,
  testInfo: TestInfo,
): Promise<void> {
  const violations = await runAxe(page);
  const key = `${label} @${testInfo.project.name}`;
  const known = KNOWN_CONTRAST_FINDINGS[key] ?? [];
  const knownTargets = new Set(known.map(([target]) => target));

  const contrastNodes =
    violations.find((v) => v.id === "color-contrast")?.nodes ?? [];
  const seenTargets = new Set(contrastNodes.map((n) => n.target.join(" > ")));

  // (a) self-pruning guard.
  const stale = known.filter(([target]) => !seenTargets.has(target));
  expect
    .soft(
      stale.map(([target, note]) => `${target} (${note})`),
      `${key}: entri KNOWN_CONTRAST_FINDINGS yang tidak muncul lagi — pangkas daftar (token sudah diperbaiki?)`,
    )
    .toEqual([]);

  // (b) everything serious/critical outside the list must be empty.
  const rest = violations
    .filter((v) => v.impact === "serious" || v.impact === "critical")
    .flatMap((v) =>
      v.nodes
        .filter(
          (n) =>
            !(
              v.id === "color-contrast" &&
              knownTargets.has(n.target.join(" > "))
            ),
        )
        .map((n) => `${v.impact} ${v.id}: ${n.target.join(" > ")}`),
    );
  expect
    .soft(rest, `${label}: serious/critical di luar daftar known`)
    .toEqual([]);

  if (violations.length > 0) {
    console.log(`[axe] ${key}: ${digest(violations)}`);
    await testInfo.attach(`axe-${label}`, {
      body: JSON.stringify(violations, null, 2),
      contentType: "application/json",
    });
  }
}

test.describe("axe WCAG 2.1 A/AA", () => {
  // Card S5-01: staff contexts once per file (the publish flow is
  // expensive); courses stay per-test with token titles.
  let editorContext: BrowserContext;
  let adminContext: BrowserContext;

  test.beforeAll(async ({ browser }) => {
    ({ editorContext, adminContext } = await createEditorAdminContexts(browser));
  });

  // Course ids the S2-02 video scan created — deleted again in afterAll.
  const videoCourseIds: string[] = [];
  // Card S3-01 quiz-scan course ids (attempts hang off these too).
  const quizCourseIds: string[] = [];
  // Card S5-02 Final-quiz scan course ids.
  const finalCourseIds: string[] = [];

  test.afterAll(async () => {
    await editorContext.close();
    await adminContext.close();
    await deleteCoursesInE2eDb(videoCourseIds);
    await deleteCoursesInE2eDb(quizCourseIds);
    await deleteCoursesInE2eDb(finalCourseIds);
  });

  test(`halaman tamu (${GUEST_PAGES.length})`, async ({ page }, testInfo) => {
    for (const path of GUEST_PAGES) {
      await test.step(path, async () => {
        await page.goto(path);
        await expectAxeClean(page, `tamu ${path}`, testInfo);
      });
    }
  });

  test("MEMBER: /belajar keadaan A lalu B, /kursus/{slug}, 403, dan (w360) drawer akun terbuka", async (
    { page, browser, request },
    testInfo,
  ) => {
    const spec = widthSpecOf(testInfo.project.name);
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);

    // Card S5-01: state A is scanned with THIS test's own published course
    // on screen — the shared database decides nothing here.
    const token = `ax${Date.now().toString(36)}${testInfo.project.name}`;
    const made = await createPublishedCourseViaApi(
      editorContext,
      adminContext,
      `${token} kursus belajar axe`,
    );

    await test.step("/belajar keadaan A (peserta baru)", async () => {
      await page.goto("/belajar");
      await expect(
        page.getByRole("article", { name: `${token} kursus belajar axe` }),
      ).toBeVisible();
      await expectAxeClean(page, "MEMBER /belajar A", testInfo);
    });

    // Card S5-03: the 8f empty state — enrolled-or-not, a member with no
    // grades scans the empty page, not a half-built card.
    await test.step("/belajar/nilai kosong (S5-03)", async () => {
      await page.goto("/belajar/nilai");
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "Belum ada quiz yang dikerjakan",
        }),
      ).toBeVisible();
      await expectAxeClean(page, "MEMBER /belajar/nilai kosong", testInfo);
    });

    // Card S5-04: the 13c empty state — still un-enrolled, so the available
    // list carries THIS test's own course (the shared DB decides nothing).
    await test.step("/belajar/kursus-saya kosong (S5-04)", async () => {
      await page.goto("/belajar/kursus-saya");
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: "Anda belum mengikuti kursus apa pun",
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("heading", {
          level: 3,
          name: `${token} kursus belajar axe`,
        }),
      ).toBeVisible();
      await expectAxeClean(page, "MEMBER /belajar/kursus-saya kosong", testInfo);
    });

    await test.step("/belajar keadaan B (setelah mendaftar via API)", async () => {
      const enroll = await page.context().request.post(
        `/api/progress/courses/${made.courseId}/enroll`,
      );
      expect(enroll.status(), await enroll.text()).toBe(201);
      await page.goto("/belajar");
      await expect(
        page
          .getByRole("region", { name: "Kursus saya" })
          .getByRole("article", { name: `${token} kursus belajar axe` }),
      ).toBeVisible();
      await expectAxeClean(page, "MEMBER /belajar B", testInfo);
    });

    // Card S6-02: the public course detail — member CTA ("Mulai belajar",
    // enrolled or not) scanned in THIS width, then the same page as a
    // GUEST in a fresh collected context (CSP watcher covers it too).
    await test.step("/kursus/{slug} detail member lalu tamu (S6-02)", async () => {
      await page.goto(`/kursus/${made.courseSlug}`);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: `${token} kursus belajar axe`,
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        page.getByRole("button", { name: "Mulai belajar" }),
      ).toBeVisible();
      await expectAxeClean(page, "MEMBER /kursus/{slug}", testInfo);

      const guest = await newCollectedContext(browser);
      try {
        const guestPage = await guest.context.newPage();
        await guestPage.goto(`/kursus/${made.courseSlug}`);
        await expect(
          guestPage.getByRole("link", { name: "Daftar & mulai belajar" }),
        ).toBeVisible();
        await expectAxeClean(guestPage, "TAMU /kursus/{slug}", testInfo);
        expectNoCspViolations(guest.violations);
      } finally {
        await guest.context.close();
      }
    });

    // Card S5-04: the filled list (a belum-dimulai card) and the course
    // progress page in its untouched state — rows belum-mulai, Final
    // locked, the ringkasan's empty average.
    await test.step("/belajar/kursus-saya terisi + progres (S5-04)", async () => {
      await page.goto("/belajar/kursus-saya");
      await expect(
        page.getByRole("heading", {
          level: 2,
          name: `${token} kursus belajar axe`,
        }),
      ).toBeVisible();
      await expectAxeClean(page, "MEMBER /belajar/kursus-saya terisi", testInfo);

      await page.goto(`/belajar/${made.courseSlug}`);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: `${token} kursus belajar axe`,
          exact: true,
        }),
      ).toBeVisible();
      await expect(
        page.getByText(/Terbuka setelah 1 materi selesai/),
      ).toBeVisible();
      await expectAxeClean(page, "MEMBER /belajar progres kursus", testInfo);
    });

    if (spec.account === "drawer") {
      await test.step("/belajar drawer akun terbuka", async () => {
        await openAccountDrawer(page);
        await expectAxeClean(page, "drawer akun terbuka", testInfo);
      });
    }

    await test.step("403 (/cms sebagai MEMBER)", async () => {
      await page.goto("/cms");
      await expect(
        page.getByRole("heading", { name: "Akses ditolak" }),
      ).toBeVisible();
      await expectAxeClean(page, "403", testInfo);
    });
  });

  // Card S2-02: the open lesson page WITH its video — the YouTube stub is
  // active (served from the real URLs, so the CSP still applies) and the
  // stub embed document itself carries lang + title precisely so axe does
  // not flag it. Below 1024 the <details> outline opens before the scan.
  test("MEMBER: materi open dengan video (S2-02, stub YouTube aktif)", async (
    { page, request },
    testInfo,
  ) => {
    const spec = widthSpecOf(testInfo.project.name);
    await stubYouTube(page);
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);

    const token = `av${Date.now().toString(36)}${testInfo.project.name}`;
    const made = await createPublishedCourseViaApi(
      editorContext,
      adminContext,
      `${token} kursus video axe`,
    );
    videoCourseIds.push(made.courseId);
    await attachVideoInE2eDb(made.lessons[0]!.id, "e2eVideo001", 100);
    const enroll = await page.context().request.post(
      `/api/progress/courses/${made.courseId}/enroll`,
    );
    expect(enroll.status(), await enroll.text()).toBe(201);

    await page.goto(`/belajar/${made.courseSlug}/${made.lessons[0]!.slug}`);
    await expect(
      page.locator('iframe[title^="Video: "]'),
    ).toBeVisible();
    if (spec.viewport.width < 1024) {
      const details = page.locator("details");
      await details.locator("summary").click();
      await expect(details).toHaveAttribute("open");
    }
    await expectAxeClean(page, "MEMBER materi open video", testInfo);
  });

  test("EDITOR: /cms dan (w360) drawer CMS terbuka", async (
    { page, request },
    testInfo,
  ) => {
    const spec = widthSpecOf(testInfo.project.name);
    const account = await createRoleAccount(request, "EDITOR");
    await signInViaApi(page.context(), account);
    await page.goto("/cms");

    await expectAxeClean(page, "EDITOR /cms", testInfo);

    if (spec.cms === "bar") {
      await openCmsDrawer(page);
      await expectAxeClean(page, "drawer CMS terbuka", testInfo);
    }

    // Card S1-01: the course list WITH a row (table + badge states) and the
    // empty builder. A tokenized title/slug keeps width projects sharing
    // the e2e database from colliding.
    const token = `a${Date.now().toString(36)}${testInfo.project.name}`;
    const response = await page.context().request.post("/api/cms/courses", {
      data: {
        title: `${token} kursus uji axe`,
        slug: `${token}-kursus-uji-axe`,
        level: "BEGINNER",
        summary: "Ringkasan netral untuk tes e2e.",
      },
    });
    expect(response.status(), await response.text()).toBe(201);
    const courseId = ((await response.json()) as { data: { id: string } }).data.id;

    await page.goto("/cms/kursus");
    // Scope to the title cell paragraph: the course title now also sits in
    // an sr-only span inside the row's "Buka" link (unique accessible
    // names), which a bare getByText would match twice.
    await expect(
      page.getByRole("paragraph").filter({ hasText: `${token} kursus uji axe` }),
    ).toBeVisible();
    await expectAxeClean(page, "EDITOR /cms/kursus berisi", testInfo);

    await page.goto(`/cms/kursus/${courseId}`);
    await expect(
      page.locator('section[aria-labelledby="builder-materi-heading"]')
        .getByText("Belum ada materi")
    ).toBeVisible();
    await expectAxeClean(page, "EDITOR /cms/kursus/{id} builder", testInfo);

    // Card S1-02: the builder with two lessons — one 80-char no-space
    // title — plus the open 21h dialog (A-19b additions).
    const filledToken = `a${Date.now().toString(36)}${testInfo.project.name}b`;
    const filledResponse = await page.context().request.post(
      "/api/cms/courses",
      {
        data: {
          title: `${filledToken} kursus uji axe berisi`,
          slug: `${filledToken}-kursus-uji-axe-berisi`,
          level: "BEGINNER",
          summary: "Ringkasan netral untuk tes e2e.",
        },
      },
    );
    expect(filledResponse.status(), await filledResponse.text()).toBe(201);
    const filledId = ((await filledResponse.json()) as { data: { id: string } })
      .data.id;
    let firstLessonId = "";
    for (const title of [
      `${filledToken}${"x".padEnd(80, "x")}`.slice(0, 80),
      `${filledToken} protein`,
    ]) {
      const lessonResponse = await page.context().request.post(
        `/api/cms/courses/${filledId}/lessons`,
        { data: { title } },
      );
      expect(lessonResponse.status(), await lessonResponse.text()).toBe(201);
      const lessonId = (
        (await lessonResponse.json()) as { data: { id: string } }
      ).data.id;
      if (firstLessonId === "") firstLessonId = lessonId;
    }

    await page.goto(`/cms/kursus/${filledId}`);
    await expect(page.getByText("2 materi · wajib berurutan")).toBeVisible();
    await expectAxeClean(page, "EDITOR builder dua materi", testInfo);

    await page.getByRole("button", { name: "+ Tambah materi" }).click();
    await expect(
      page.getByRole("dialog").getByLabel("Judul materi"),
    ).toBeVisible();
    await expectAxeClean(page, "EDITOR builder dialog tambah materi", testInfo);

    // Card S1-04: the two content-editing pages — the lesson editor and
    // the course description editor (same pattern as the builder above).
    await page.goto(`/cms/kursus/${filledId}/materi/${firstLessonId}`);
    await expect(
      page.getByRole("textbox", { name: "Teks materi" }),
    ).toBeVisible();
    await expectAxeClean(page, "EDITOR editor materi", testInfo);

    await page.goto(`/cms/kursus/${filledId}/deskripsi`);
    await expect(page.getByRole("textbox", { name: "Deskripsi" })).toBeVisible();
    await expectAxeClean(page, "EDITOR deskripsi kursus", testInfo);
  });

  test("EDITOR: editor quiz + dialog sunting soal (S1-09)", async (
    { page, request },
    testInfo,
  ) => {
    // Card S1-09 §6: the quiz editor page (FINAL quiz with two questions,
    // so both marker shapes render) and the EDIT dialog of soal 1 — it has
    // a key, so the "Kunci" row rides along (a brand-new dialog has no key
    // row). A question POST needs the page's signed-in context.
    const editor = await createRoleAccount(request, "EDITOR");
    await signInViaApi(page.context(), editor);
    const token = `q${Date.now().toString(36)}${testInfo.project.name}`;
    const created = await page.context().request.post("/api/cms/courses", {
      data: {
        title: `${token} kursus uji axe quiz`,
        slug: `${token}-kursus-uji-axe-quiz`,
        level: "BEGINNER",
        summary: "Ringkasan netral untuk tes e2e.",
      },
    });
    expect(created.status(), await created.text()).toBe(201);
    const courseId = ((await created.json()) as { data: { id: string } }).data
      .id;

    // The FINAL quiz id is not part of the course answer — E2E database.
    const rows = await withE2eDb(
      (sql) => sql`select final_quiz_id as id from courses where id = ${courseId}`,
    );
    const quizId = rows[0]?.id as string;
    expect(quizId, "kursus punya quiz FINAL").toBeTruthy();

    for (const [index, type] of ["SINGLE_CHOICE", "TRUE_FALSE"].entries()) {
      const options =
        type === "SINGLE_CHOICE"
          ? [
              { text: "Opsi satu", isCorrect: false },
              { text: "Opsi dua", isCorrect: true },
              { text: "Opsi tiga", isCorrect: false },
              { text: "Opsi empat", isCorrect: false },
            ]
          : [
              { text: "Benar", isCorrect: true },
              { text: "Salah", isCorrect: false },
            ];
      const question = await page.context().request.post(
        `/api/cms/quizzes/${quizId}/questions`,
        {
          data: {
            type,
            text: `Pertanyaan axe ke ${index + 1} untuk tes e2e.`,
            explanation: "Pembahasan axe untuk tes e2e.",
            options,
          },
        },
      );
      expect(question.status(), await question.text()).toBe(201);
    }

    await page.goto(`/cms/quiz/${quizId}`);
    await expect(page.getByText("2 dari 20 soal")).toBeVisible();
    await expectAxeClean(page, "EDITOR editor quiz", testInfo);

    await page.getByRole("button", { name: "Sunting soal 01" }).click();
    await expect(
      page.getByRole("dialog").getByText("Soal 01 dari 2"),
    ).toBeVisible();
    await expectAxeClean(page, "EDITOR dialog sunting soal", testInfo);
  });

  test("tamu: menu ponsel terbuka (w360 saja)", async ({ page }, testInfo) => {
    const spec = widthSpecOf(testInfo.project.name);
    test.skip(!spec.header.bukaMenu, "state terbuka hanya di w360");
    await page.goto("/");
    await openGuestMenu(page);
    await expectAxeClean(page, "menu ponsel terbuka", testInfo);
  });

  // Card S2-01 §8: the lesson page's three states — open (at w360 with
  // the <details> outline OPEN), locked, and not-enrolled — scanned with
  // this test's OWN courses (shared database). The locked panel's h1→h3
  // heading skip lands as a KNOWN moderate (same deviation family as
  // S5-01 state C; approved with the S2-01 plan review, 14 Nov —
  // empty-state.tsx stays as is).
  test("MEMBER: halaman materi open/locked/not-enrolled (S2-01)", async (
    { page, request },
    testInfo,
  ) => {
    const spec = widthSpecOf(testInfo.project.name);
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);

    const token = `axm${Date.now().toString(36)}${testInfo.project.name}`;
    const made = await createPublishedCourseViaApi(
      editorContext,
      adminContext,
      `${token} kursus materi axe`,
      { lessons: 2 },
    );
    const other = await createPublishedCourseViaApi(
      editorContext,
      adminContext,
      `${token} kursus lain axe`,
    );

    // not-enrolled (course `other` — this member never enrolls into it).
    await page.goto(`/belajar/${other.courseSlug}/${other.lessons[0]!.slug}`);
    await expect(
      page.getByRole("heading", {
        level: 2,
        name: "Anda belum mengikuti kursus ini",
      }),
    ).toBeVisible();
    await expectAxeClean(page, "materi not-enrolled", testInfo);

    const enroll = await page.context().request.post(
      `/api/progress/courses/${made.courseId}/enroll`,
    );
    expect(enroll.status(), await enroll.text()).toBe(201);

    // open (materi 1) — on the phone layout the outline <details> opens
    // before the scan so the nav rows ride along.
    await page.goto(`/belajar/${made.courseSlug}/${made.lessons[0]!.slug}`);
    await expect(
      page.getByText(
        `Isi materi netral ${token} kursus materi axe materi 1 untuk tes e2e.`,
      ),
    ).toBeVisible();
    if (spec.bottomNav) {
      await page.locator("details").locator("summary").click();
      await expect(page.locator("details")).toHaveAttribute("open");
    }
    await expectAxeClean(page, "materi open", testInfo);

    // locked (materi 2 before any quiz attempt).
    await page.goto(`/belajar/${made.courseSlug}/${made.lessons[1]!.slug}`);
    await expect(
      page.getByRole("heading", { level: 3, name: "Materi ini belum terbuka" }),
    ).toBeVisible();
    await expectAxeClean(page, "materi locked", testInfo);
  });

  // Card S3-01 §8: the five quiz states — materi dengan dialog terbuka,
  // aturan, soal, ringkasan, hasil — one member driving a single attempt
  // through all of them (nothing answered, so the result stays "Belum
  // lulus"). The lesson-page dialog scan follows the S2-01 pattern: below
  // 1024 the outline <details> opens first so the nav rows ride along.
  test("MEMBER: quiz aturan/soal/ringkasan/hasil + materi dialog (S3-01)", async (
    { page, request },
    testInfo,
  ) => {
    const spec = widthSpecOf(testInfo.project.name);
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);

    const token = `aq${Date.now().toString(36)}${testInfo.project.name}`;
    const made = await createPublishedCourseViaApi(
      editorContext,
      adminContext,
      `${token} kursus quiz axe`,
      { lessons: 2 },
    );
    quizCourseIds.push(made.courseId);
    const enroll = await page.context().request.post(
      `/api/progress/courses/${made.courseId}/enroll`,
    );
    expect(enroll.status(), await enroll.text()).toBe(201);

    await page.goto(`/belajar/${made.courseSlug}/${made.lessons[0]!.slug}`);
    // The outline opens BEFORE the dialog — Radix's modal scrim would
    // swallow the summary click otherwise.
    if (spec.viewport.width < 1024) {
      const details = page.locator("details");
      await details.locator("summary").click();
      await expect(details).toHaveAttribute("open");
    }
    await page.getByRole("button", { name: "Tandai selesai & mulai quiz" }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await test.step("materi dengan dialog terbuka", async () => {
      await expectAxeClean(page, "materi dialog quiz", testInfo);
    });

    await page.getByRole("link", { name: "Lanjut ke aturan quiz" }).click();
    await test.step("aturan", async () => {
      await expect(
        page.getByRole("heading", { name: "Aturan quiz sebelum timer jalan" }),
      ).toBeVisible();
      await expectAxeClean(page, "quiz aturan", testInfo);
    });

    await page.getByRole("button", { name: "Saya paham, mulai quiz" }).click();
    await test.step("soal", async () => {
      await expect(
        page.getByText("Soal 1 dari 10 · Satu kesempatan"),
      ).toBeVisible();
      // Answer ONE question correctly → score 10. The score must be ≥ 2
      // characters for axe's color-contrast to judge it (a single "0" is
      // skipped as "content too short", which would silently un-test the
      // outline contrast checked in the last step).
      await page
        .getByRole("radio", { name: /Opsi satu/ })
        .locator("..")
        .click();
      await expectAxeClean(page, "quiz soal", testInfo);
    });

    await test.step("ringkasan", async () => {
      // Exactly one chip grid is visible per width (mobile row <1024, side
      // card ≥1024) — the other copy is display:none and not matched.
      await page.getByRole("button", { name: "Soal 10, belum dijawab" }).click();
      await page.getByRole("button", { name: "Lihat ringkasan" }).click();
      await expect(
        page.getByText("1 dijawab · 9 belum dijawab · 0 ragu-ragu"),
      ).toBeVisible();
      await expectAxeClean(page, "quiz ringkasan", testInfo);
    });

    await test.step("hasil", async () => {
      await page.getByRole("button", { name: "Kumpulkan sekarang" }).click();
      await expect(page.getByText("Belum lulus")).toBeVisible();
      await expectAxeClean(page, "quiz hasil", testInfo);
    });

    // Back on the lesson page the outline's "kini" row now carries the
    // score over bg-primary-tint — the contrast fix lives HERE, so the
    // scan must cover this state too (owner review of PR #138). No dialog
    // on this page; below 1024 the outline <details> opens for the rows.
    await test.step("materi setelah quiz", async () => {
      await page.getByRole("link", { name: "Kembali ke materi" }).click();
      await expect(
        page.getByRole("link", { name: "Lihat Hasil & Pembahasan" }),
      ).toBeVisible();
      if (spec.viewport.width < 1024) {
        const details = page.locator("details");
        await details.locator("summary").click();
        await expect(details).toHaveAttribute("open");
      }
      // The score "10" itself rides the scanned tree at both widths
      // (:visible — the details copy hides at ≥1024, the side card below).
      await expect(
        page.locator("ol span.font-mono:visible").filter({ hasText: "10" }),
      ).toBeVisible();
      await expectAxeClean(page, "materi setelah quiz", testInfo);
    });
  });

  // Card S5-02: the Final rules + result screens. Everything between the
  // two scans runs through the API (local copies of the belajar-quiz.spec.ts
  // answer pattern — the lesson-quiz UI itself is that spec's job): both
  // lessons completed 70/50, the Final attempt answered 8/10 → 80 → Lulus
  // kursus, so the result scan sees the PASSED variant with the big score,
  // the formula and the review items.
  test("MEMBER: Final Quiz aturan & hasil (S5-02)", async (
    { page, request },
    testInfo,
  ) => {
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);

    const token = `af${Date.now().toString(36)}${testInfo.project.name}`;
    const made = await createPublishedCourseViaApi(
      editorContext,
      adminContext,
      `${token} kursus final axe`,
      { lessons: 2 },
    );
    finalCourseIds.push(made.courseId);
    const enroll = await page.context().request.post(
      `/api/progress/courses/${made.courseId}/enroll`,
    );
    expect(enroll.status(), await enroll.text()).toBe(201);

    const startAttempt = async (url: string) => {
      const response = await page.context().request.post(url, { data: {} });
      expect(response.status(), await response.text()).toBe(201);
      return ((await response.json()) as { data: { attemptId: string } }).data
        .attemptId;
    };
    const answerAllCorrect = async (attemptId: string, quizId: string, correct: number) => {
      const rows = (await withE2eDb((sql) => sql`
          select q.id as question_id, qo.id as option_id, qo.is_correct as is_correct
          from questions q
          join question_options qo on qo.question_id = q.id
          where q.quiz_id = ${quizId}
          order by q.order_index asc, qo.order_index asc
        `)) as {
        question_id: string;
        option_id: string;
        is_correct: boolean;
      }[];
      const byQuestion = new Map<string, typeof rows>();
      for (const row of rows) {
        byQuestion.set(row.question_id, [
          ...(byQuestion.get(row.question_id) ?? []),
          row,
        ]);
      }
      for (const [index, [questionId, options]] of [...byQuestion.entries()].entries()) {
        if (index >= correct) continue;
        const option = options.find((row) => row.is_correct);
        const response = await page.context().request.put(
          `/api/quiz/attempts/${attemptId}/answers/${questionId}`,
          { data: { optionId: option!.option_id } },
        );
        expect(response.status(), await response.text()).toBe(200);
      }
    };
    const finishQuiz = async (url: string, quizId: string, correct: number) => {
      const attemptId = await startAttempt(url);
      await answerAllCorrect(attemptId, quizId, correct);
      const submitted = await page
        .context()
        .request.post(`/api/quiz/attempts/${attemptId}/submit`, { data: {} });
      expect(submitted.status(), await submitted.text()).toBe(200);
    };

    for (const [lesson, correct] of [
      [made.lessons[0]!, 7],
      [made.lessons[1]!, 5],
    ] as const) {
      await finishQuiz(`/api/quiz/lessons/${lesson.id}/attempt`, lesson.quizId, correct);
    }

    await test.step("final aturan", async () => {
      await page.goto(`/belajar/${made.courseSlug}/final-quiz`);
      await expect(
        page.getByRole("heading", {
          name: /Final Quiz menentukan \d+% Nilai Akhir/,
        }),
      ).toBeVisible();
      await expectAxeClean(page, "final aturan", testInfo);
    });

    await finishQuiz(`/api/quiz/courses/${made.courseId}/final-attempt`, made.finalQuizId, 8);

    await test.step("final hasil", async () => {
      await page.goto(`/belajar/${made.courseSlug}/final-quiz`);
      await expect(page.getByText("Lulus kursus")).toBeVisible();
      await expectAxeClean(page, "final hasil", testInfo);
    });

    // Card S5-04: the FINISHED progress page — the Selesai rows (one Belum
    // lulus), the Final row's Sudah dikerjakan, the stored verdict.
    await test.step("/belajar/{kursus} progres selesai (S5-04)", async () => {
      await page.goto(`/belajar/${made.courseSlug}`);
      await expect(
        page.getByRole("heading", {
          level: 1,
          name: `${token} kursus final axe`,
          exact: true,
        }),
      ).toBeVisible();
      await expect(page.getByText("Sudah dikerjakan")).toBeVisible();
      await expectAxeClean(page, "MEMBER /belajar progres selesai", testInfo);
    });

    // Card S5-03: the FILLED transcript — the same 70/50 + Final 80 data,
    // so the scan covers the table, the Final row, and the formula box.
    await test.step("/belajar/nilai terisi (S5-03)", async () => {
      await page.goto("/belajar/nilai");
      const section = page.locator("section", {
        has: page.getByRole("heading", {
          level: 2,
          name: `${token} kursus final axe`,
          exact: true,
        }),
      });
      await expect(section.getByText("Lulus", { exact: true })).toBeVisible();
      await expect(section.getByText("68", { exact: true })).toBeVisible();
      await expectAxeClean(page, "MEMBER /belajar/nilai terisi", testInfo);
    });
  });

  // Card S1-08 §8: both submit dialogs (complete + 3-pending checklist),
  // the publish dialog, the ADMIN queue (with a row — never count-
  // asserted, shared e2e database), and the fresh-EDITOR empty queue +
  // "Perlu revisi" variant.
  test("kirim & terbitkan: dialog kirim/terbitkan + /cms/konten (S1-08)", async (
    { page, request },
    testInfo,
  ) => {
    const editor = await createRoleAccount(request, "EDITOR");
    const freshEditor = await createRoleAccount(request, "EDITOR");
    const admin = await createRoleAccount(request, "ADMIN");
    await signInViaApi(page.context(), editor);
    const token = `p${Date.now().toString(36)}${testInfo.project.name}`;
    const complete = await createPublishableCourseViaApi(
      page.context(),
      `${token} kursus axe lengkap`,
    );
    const bareId = await createCourseViaApi(page.context(), {
      title: `${token} kursus axe polos`,
    });

    await page.goto(`/cms/kursus/${complete.courseId}`);
    await page.getByRole("button", { name: "Kirim untuk persetujuan" }).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.getByText("Semua syarat terpenuhi")).toBeVisible();
    await expectAxeClean(page, "dialog kirim lengkap", testInfo);
    await dialog.getByRole("button", { name: "Kembali menyunting" }).click();
    await expect(dialog).toHaveCount(0);

    await page.goto(`/cms/kursus/${bareId}`);
    await page.getByRole("button", { name: "Kirim untuk persetujuan" }).click();
    await expect(dialog.getByText("4 hal belum lengkap")).toBeVisible();
    await expectAxeClean(page, "dialog kirim belum lengkap", testInfo);
    await dialog.getByRole("button", { name: "Kembali menyunting" }).click();

    // The publish side needs an IN_REVIEW course: submit as the EDITOR,
    // then hand the same context to the ADMIN.
    const submitted = await page.context().request.post(
      `/api/cms/courses/${complete.courseId}/submit`,
    );
    expect(submitted.status(), await submitted.text()).toBe(200);
    await signInViaApi(page.context(), admin);

    await page.goto("/cms/konten");
    await expect(
      page.getByRole("link", { name: `${token} kursus axe lengkap` }),
    ).toBeVisible();
    await expectAxeClean(page, "ADMIN /cms/konten berisi", testInfo);

    await page.goto(`/cms/kursus/${complete.courseId}`);
    await page.getByRole("button", { name: "Setujui & terbitkan" }).click();
    await expect(dialog.getByText("Terbitkan kursus ini?")).toBeVisible();
    await expectAxeClean(page, "dialog terbitkan", testInfo);
    await dialog.getByRole("button", { name: "Batal" }).click();
    await expect(dialog).toHaveCount(0);

    await signInViaApi(page.context(), freshEditor);
    await page.goto("/cms/konten");
    await expect(
      page.getByText("Tidak ada kursus yang menunggu persetujuan."),
    ).toBeVisible();
    await expectAxeClean(page, "EDITOR baru /cms/konten kosong", testInfo);

    await page.goto("/cms/konten?status=perlu-revisi");
    await expect(
      page.getByText("Belum ada konten yang perlu direvisi."),
    ).toBeVisible();
    await expectAxeClean(page, "EDITOR perlu revisi", testInfo);
  });

  // Card S5-05: the profile page — the closed state first, then the
  // password form OPEN (labels, pills, and the autocomplete wiring ride
  // the scanned tree; the account has a password, so the form is the
  // hasPassword=true variant).
  test("MEMBER: /profil (S5-05)", async ({ page, request }, testInfo) => {
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);

    await page.goto("/profil");
    await expect(
      page.getByRole("heading", { level: 1, name: "Profil & pengaturan" }),
    ).toBeVisible();
    await expectAxeClean(page, "MEMBER /profil", testInfo);

    await page.getByRole("button", { name: "Ubah password" }).click();
    await expect(page.getByLabel("Password saat ini")).toBeVisible();
    await expectAxeClean(page, "MEMBER /profil form password terbuka", testInfo);
  });

  // Card S3-03: the participant report page (form, then menunggu) and the
  // three reset-attempt CMS pages. The report is removed again in finally
  // — it references the attempt, which the shared afterAll cleanup
  // deletes with the course.
  test("MEMBER + ADMIN: laporan gangguan + /cms/reset-attempt (S3-03)", async (
    { page, request },
    testInfo,
  ) => {
    const spec = widthSpecOf(testInfo.project.name);
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);

    const token = `ar${Date.now().toString(36)}${testInfo.project.name}`;
    const made = await createPublishedCourseViaApi(
      editorContext,
      adminContext,
      `${token} kursus laporan axe`,
      { lessons: 1 },
    );
    quizCourseIds.push(made.courseId);
    const enroll = await page.context().request.post(
      `/api/progress/courses/${made.courseId}/enroll`,
    );
    expect(enroll.status(), await enroll.text()).toBe(201);
    const started = await page.context().request.post(
      `/api/quiz/lessons/${made.lessons[0]!.id}/attempt`,
      { data: {} },
    );
    expect(started.status(), await started.text()).toBe(201);
    const attemptId = ((await started.json()) as { data: { attemptId: string } })
      .data.attemptId;
    const submitted = await page
      .context()
      .request.post(`/api/quiz/attempts/${attemptId}/submit`, { data: {} });
    expect(submitted.status(), await submitted.text()).toBe(200);

    const admin = await adminContext.newPage();
    await admin.setViewportSize(spec.viewport);
    try {
      const reportPath = `/belajar/${made.courseSlug}/${made.lessons[0]!.slug}/quiz/laporan`;
      await page.goto(reportPath);
      await expect(
        page.getByRole("heading", { level: 1, name: "Quiz terputus di tengah jalan?" }),
      ).toBeVisible();
      await expectAxeClean(page, "MEMBER laporan form", testInfo);

      const report = await page.context().request.post(
        `/api/quiz/attempts/${attemptId}/report`,
        {
          data: {
            category: "OTHER",
            description: "Cerita netral untuk pemindaian aksesibilitas.",
          },
        },
      );
      expect(report.status(), await report.text()).toBe(201);
      const reportNumber = ((await report.json()) as { data: { number: number } })
        .data.number;
      await page.goto(reportPath);
      await expect(page.getByText("Menunggu ditinjau", { exact: true })).toBeVisible();
      await expectAxeClean(page, "MEMBER laporan menunggu", testInfo);

      await admin.goto("/cms/reset-attempt");
      await expect(
        admin.getByRole("link", { name: new RegExp(`R-${reportNumber} `) }),
      ).toBeVisible();
      await expectAxeClean(admin, "ADMIN /cms/reset-attempt", testInfo);

      await admin.goto(`/cms/reset-attempt/${reportNumber}`);
      await expect(
        admin.getByRole("heading", { level: 1, name: `Laporan R-${reportNumber}` }),
      ).toBeVisible();
      await expectAxeClean(admin, "ADMIN tinjau laporan", testInfo);

      await admin.goto(
        `/cms/reset-attempt/baru?email=${encodeURIComponent(account.email)}`,
      );
      await expect(
        admin.getByRole("group", { name: "Pilih attempt yang direset" }),
      ).toBeVisible();
      await expectAxeClean(admin, "ADMIN reset tanpa laporan", testInfo);
    } finally {
      await admin.close();
      await withE2eDb(
        (sql) => sql`delete from quiz_attempt_reports where attempt_id = ${attemptId}`,
      );
    }
  });
  // Card S5-06: /cms/pengguna (search for one unique email), the user
  // detail (ADMIN), the Nonaktifkan dialog, the Ubah peran dialog
  // (SUPER_ADMIN), and /masuk with the deactivated-account banner (the
  // Google callback state — same banner as the email path).
  test("ADMIN + SUPER_ADMIN: /cms/pengguna, detail, dua dialog, /masuk nonaktif (S5-06)", async (
    { page, browser, request },
    testInfo,
  ) => {
    const spec = widthSpecOf(testInfo.project.name);
    const member = await createRoleAccount(request, "MEMBER", { name: "Rina Axe Netral" });
    const memberId = (
      await withE2eDb((sql) => sql`select id from users where email = ${member.email}`)
    )[0]!.id as string;

    const admin = await adminContext.newPage();
    await admin.setViewportSize(spec.viewport);
    const { context: superContext } = await newCollectedContext(browser);
    const superAdmin = await createRoleAccount(superContext.request, "SUPER_ADMIN");
    await signInViaApi(superContext, superAdmin);
    const superPage = await superContext.newPage();
    await superPage.setViewportSize(spec.viewport);
    try {
      await admin.goto(`/cms/pengguna?q=${encodeURIComponent(member.email)}`);
      await expect(admin.getByRole("heading", { level: 1, name: "Pengguna" })).toBeVisible();
      await expectAxeClean(admin, "ADMIN /cms/pengguna", testInfo);

      await admin.goto(`/cms/pengguna/${memberId}`);
      await expect(admin.getByRole("heading", { level: 1, name: "Rina Axe Netral" })).toBeVisible();
      await expectAxeClean(admin, "ADMIN detail pengguna", testInfo);

      await admin.getByRole("button", { name: "Nonaktifkan", exact: true }).click();
      await expect(admin.getByRole("dialog")).toBeVisible();
      await expectAxeClean(admin, "ADMIN dialog nonaktifkan", testInfo);

      await superPage.goto(`/cms/pengguna/${memberId}`);
      await superPage.getByRole("button", { name: "Ubah peran" }).click();
      await expect(superPage.getByRole("dialog")).toBeVisible();
      await expectAxeClean(superPage, "SUPER_ADMIN dialog ubah peran", testInfo);

      await page.goto("/masuk?error=account_suspended");
      await expect(page.getByText("Akun ini sedang dinonaktifkan.", { exact: true })).toBeVisible();
      await expectAxeClean(page, "tamu /masuk akun nonaktif", testInfo);
    } finally {
      await admin.close();
      await superContext.close();
    }
  });
});
