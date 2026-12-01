// Card S1-06 E2E (3 tests — CI budget). STORAGE_DRIVER=memory (e2e/env.ts):
// uploads live in the server process, /media/{id} answers 200 with bytes.
//
// (1) EDITOR uploads 2 images (PNG + JPEG) + 1 refused file in 24c (alt
//     per image before sending) → grid via search → alt edited in the
//     detail panel; server-side refusals (SVG, text renamed .png, > 4 MB)
//     through the API; widths 1280 / 768 (24t sheet → Detail) / 360
//     (full-screen detail), no horizontal scroll, touch targets ≥ 44.
// (2) Cover flow: SAMPUL empty → picker → "Pasang sampul" → item 5 met
//     (7 / 7) → submit + publish (existing endpoints) → cover on /kursus,
//     /kursus/{slug} (with its alt) and the member dashboard; deleting the
//     used asset → 24b refused; a DRAFT course's cover released → delete
//     confirmed (24b second state) → gone.
// (3) Permissions + serving: EDITOR sees no "Hapus…" on an ADMIN's asset
//     and gets 403 from the API; /media/{random | not-a-uuid | video} → 404.
//
// The e2e database is shared: assets are found by a UNIQUE token in their
// file name, never by library totals or list position (owner answer Q2).
import type { BrowserContext, Page } from "@playwright/test";

import {
  createRoleAccount,
  expect,
  newCollectedContext,
  signInViaApi,
  test,
  withE2eDb,
} from "./fixtures";
import {
  COVER_FIXTURE_JPG,
  COVER_FIXTURE_PNG,
  createEditorAdminContexts,
  createPublishableCourseViaApi,
  deleteCoursesInE2eDb,
  expectNoHorizontalScroll,
  expectTouchTarget,
  maybeScreenshot,
  randomToken,
} from "./layout/helpers";
import { readFileSync } from "node:fs";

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

const PNG = readFileSync(COVER_FIXTURE_PNG);
const JPG = readFileSync(COVER_FIXTURE_JPG);

/** Upload through the real endpoint; returns the asset id. */
async function uploadViaApi(
  context: BrowserContext,
  name: string,
  altText = "Gambar netral untuk tes e2e",
): Promise<string> {
  const response = await context.request.post("/api/cms/media", {
    multipart: {
      file: { name, mimeType: "image/png", buffer: PNG },
      altText,
    },
  });
  expect(response.status(), await response.text()).toBe(201);
  return ((await response.json()) as { data: { id: string } }).data.id;
}

async function openLibrary(page: Page, q: string): Promise<void> {
  await page.goto(`/cms/media?q=${encodeURIComponent(q)}`);
  await expect(page.getByRole("heading", { level: 1, name: "Media" })).toBeVisible();
}

test("unggah 24c → grid → ubah alt; penolakan server; 1280 / 768 / 360", async ({}, testInfo) => {
  const page = await editorContext.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  const t = randomToken("md");

  await test.step("server refuses SVG, renamed text, > 4 MB and blank alt", async () => {
    const svg = await editorContext.request.post("/api/cms/media", {
      multipart: {
        file: { name: `${t}.svg`, mimeType: "image/svg+xml", buffer: Buffer.from("<svg xmlns='http://www.w3.org/2000/svg'/>") },
        altText: "Alt",
      },
    });
    expect(svg.status()).toBe(400);
    expect(JSON.stringify(await svg.json())).toContain("Hanya gambar JPG, PNG, atau WEBP.");

    const renamed = await editorContext.request.post("/api/cms/media", {
      multipart: {
        file: { name: `${t}-palsu.png`, mimeType: "image/png", buffer: Buffer.from("ini bukan gambar") },
        altText: "Alt",
      },
    });
    expect(renamed.status()).toBe(400);

    const big = Buffer.alloc(4 * 1024 * 1024 + 1);
    PNG.copy(big);
    const tooBig = await editorContext.request.post("/api/cms/media", {
      multipart: { file: { name: `${t}-besar.png`, mimeType: "image/png", buffer: big }, altText: "Alt" },
    });
    expect(tooBig.status()).toBe(413);

    const noAlt = await editorContext.request.post("/api/cms/media", {
      multipart: { file: { name: `${t}-tanpa-alt.png`, mimeType: "image/png", buffer: PNG }, altText: "  " },
    });
    expect(noAlt.status()).toBe(400);

    // None of the refused files became an asset.
    const rows = await withE2eDb(
      (sql) => sql`select count(*)::int as n from media_assets where filename like ${`${t}%`}`,
    );
    expect(rows[0]?.n).toBe(0);
  });

  await test.step("24c: two images uploaded in order, one refused with a reason", async () => {
    await openLibrary(page, t);
    await page.getByRole("button", { name: "Unggah" }).click();
    const dialog = page.getByRole("dialog", { name: "Unggah ke media" });
    await expect(dialog).toBeVisible();
    await dialog.locator('input[type="file"]').setInputFiles([
      { name: `${t}-satu.png`, mimeType: "image/png", buffer: PNG },
      { name: `${t}-dua.jpg`, mimeType: "image/jpeg", buffer: JPG },
      { name: `${t}-video.mp4`, mimeType: "video/mp4", buffer: Buffer.from("00") },
    ]);
    await expect(dialog.getByText("Media library hanya menerima gambar JPG, PNG, atau WEBP.")).toBeVisible();

    // Alt is required BEFORE sending: an empty one blocks that file only.
    await dialog.getByRole("textbox", { name: `Teks alternatif untuk ${t}-satu.png` }).fill("Gradasi netral satu");
    await dialog.getByRole("button", { name: "Unggah" }).click();
    await expect(dialog.getByText("Tulis teks alternatif dulu.")).toBeVisible();
    await dialog.getByRole("textbox", { name: `Teks alternatif untuk ${t}-dua.jpg` }).fill("Gradasi netral dua");
    await dialog.getByRole("button", { name: "Unggah" }).click();
    await expect(dialog.getByText("Selesai")).toHaveCount(2);
    await maybeScreenshot(page, "s1-06-24c-unggah", testInfo.project.name);
    await dialog.getByRole("button", { name: "Tutup" }).first().click();
  });

  await test.step("24a grid + detail panel: edit the default alt", async () => {
    await openLibrary(page, t);
    const cards = page.getByRole("link", { name: new RegExp(`^${t}-`) });
    await expect(cards).toHaveCount(2);
    await expect(page.getByText("TIDAK DIPAKAI", { exact: true })).toHaveCount(2);
    await maybeScreenshot(page, "s1-06-24a-berisi-1280", testInfo.project.name);

    await page.getByRole("link", { name: new RegExp(`^${t}-satu\\.png`) }).click();
    const panel = page.getByRole("complementary", { name: "Detail aset" });
    await expect(panel.getByRole("heading", { name: `${t}-satu.png` })).toBeVisible();
    await expect(panel.getByText("19 / 125")).toBeVisible();
    await panel.getByRole("textbox", { name: "Teks alternatif" }).fill("Gradasi netral satu, diperbarui");
    await panel.getByRole("button", { name: "Simpan" }).click();
    await expect(panel.getByText("Tersimpan")).toBeVisible();
    await expect(panel.getByText("Ganti file")).toHaveCount(0);
    await expect(panel.getByText(/WEBP/)).toHaveCount(0);
    await expectNoHorizontalScroll(page, "media 1280");
  });

  await test.step("24a empty search", async () => {
    await openLibrary(page, `${t}-tidak-ada`);
    await expect(page.getByText("Tidak ada aset yang cocok.")).toBeVisible();
    await maybeScreenshot(page, "s1-06-24a-kosong-1280", testInfo.project.name);
  });

  await test.step("24t 768: bottom sheet → Detail", async () => {
    await page.setViewportSize({ width: 768, height: 900 });
    await openLibrary(page, t);
    await page.getByRole("link", { name: new RegExp(`^${t}-dua\\.jpg`) }).click();
    const sheet = page.getByRole("region", { name: "Aset terpilih" });
    await expect(sheet.getByText(`${t}-dua.jpg`)).toBeVisible();
    await expect(sheet.getByText("Tidak dipakai", { exact: true })).toBeVisible();
    await expectTouchTarget(sheet.getByRole("button", { name: "Detail", exact: true }), "24t Detail");
    await maybeScreenshot(page, "s1-06-24t-lembar-768", testInfo.project.name);
    await sheet.getByRole("button", { name: "Detail", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Detail aset" })).toBeVisible();
    await expectNoHorizontalScroll(page, "media 768");
    await page.keyboard.press("Escape");
  });

  await test.step("360: 2-column grid, full-screen detail, touch targets", async () => {
    await page.setViewportSize({ width: 360, height: 800 });
    await openLibrary(page, t);
    await expectNoHorizontalScroll(page, "media 360");
    await expectTouchTarget(page.getByRole("button", { name: "Unggah" }), "360 Unggah");
    await expectTouchTarget(
      page.getByRole("navigation", { name: "Saring media" }).getByRole("link", { name: /Semua/ }),
      "360 tab Semua",
    );
    await maybeScreenshot(page, "s1-06-grid-360", testInfo.project.name);
    await page.getByRole("link", { name: new RegExp(`^${t}-satu\\.png`) }).click();
    const dialog = page.getByRole("dialog", { name: "Detail aset" });
    await expect(dialog.getByRole("heading", { name: `${t}-satu.png` })).toBeVisible();
    await expectNoHorizontalScroll(page, "media detail 360");
    await maybeScreenshot(page, "s1-06-detail-360", testInfo.project.name);
  });

  await page.close();
});

test("sampul: pilih → 7 / 7 → terbit → katalog, detail, dasbor; hapus terlindungi", async ({ browser }, testInfo) => {
  const page = await editorContext.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  const t = randomToken("sp");
  const coverName = `${t}-sampul.png`;
  const assetId = await uploadViaApi(editorContext, coverName, "Alt bawaan sampul");

  const created = await createPublishableCourseViaApi(editorContext, `${t} Kursu Bersampul`);
  courseIds.push(created.courseId);
  // The helper attached the worker cover; release it to start from 21g.
  const cleared = await editorContext.request.delete(`/api/cms/courses/${created.courseId}/cover`);
  expect(cleared.status()).toBe(200);

  await test.step("SAMPUL empty → picker → Pasang sampul → 7 / 7", async () => {
    await page.goto(`/cms/kursus/${created.courseId}`);
    await expect(page.getByText("6 / 7")).toBeVisible();
    await expect(page.getByText("Sampul + teks alternatif belum dipasang")).toBeVisible();
    await maybeScreenshot(page, "s1-06-sampul-kosong", testInfo.project.name);

    await page.getByRole("button", { name: "+ Pilih dari media" }).click();
    const picker = page.getByRole("dialog", { name: "Pilih sampul" });
    await picker.getByRole("searchbox").fill(coverName);
    await picker.getByRole("button", { name: new RegExp(coverName.replace(".", "\\.")) }).click();
    const alt = picker.getByRole("textbox", { name: "Teks alternatif" });
    await expect(alt).toHaveValue("Alt bawaan sampul");
    await alt.fill("Gradasi netral sebagai sampul kursus");
    await maybeScreenshot(page, "s1-06-pemilih-sampul", testInfo.project.name);
    await picker.getByRole("button", { name: "Pasang sampul" }).click();
    await expect(picker).toBeHidden();
    await expect(page.getByText("7 / 7")).toBeVisible();
    // Review PR 164: the trigger left the DOM — focus goes to "Ganti".
    await expect(page.getByRole("button", { name: "Ganti" })).toBeFocused();
    await expect(page.getByRole("img", { name: "Gradasi netral sebagai sampul kursus" })).toBeVisible();
    await maybeScreenshot(page, "s1-06-sampul-terisi", testInfo.project.name);
  });

  let slug = "";
  await test.step("submit + publish through the existing endpoints", async () => {
    const submit = await editorContext.request.post(`/api/cms/courses/${created.courseId}/submit`);
    expect(submit.status(), await submit.text()).toBe(200);
    const publish = await adminContext.request.post(`/api/cms/courses/${created.courseId}/publish`);
    expect(publish.status(), await publish.text()).toBe(200);
    slug = ((await publish.json()) as { data: { slug: string } }).data.slug;
  });

  await test.step("cover on /kursus and /kursus/{slug}; /media/{id} serves the bytes", async () => {
    const guest = (await newCollectedContext(browser)).context;
    const guestPage = await guest.newPage();
    await guestPage.setViewportSize({ width: 1280, height: 900 });

    await guestPage.goto("/kursus");
    const card = guestPage.getByRole("article").filter({ hasText: `${t} Kursu Bersampul` });
    await expect(card.locator(`img[src="/media/${assetId}"]`)).toHaveAttribute("alt", "");
    await maybeScreenshot(guestPage, "s1-06-katalog-sampul", testInfo.project.name);

    await guestPage.goto(`/kursus/${slug}`);
    await expect(
      guestPage.getByRole("img", { name: "Gradasi netral sebagai sampul kursus" }),
    ).toBeVisible();
    await maybeScreenshot(guestPage, "s1-06-detail-sampul", testInfo.project.name);

    const served = await guest.request.get(`/media/${assetId}`, { maxRedirects: 0 });
    expect(served.status()).toBe(200);
    expect(served.headers()["content-type"]).toBe("image/png");
    expect(served.headers()["x-content-type-options"]).toBe("nosniff");
    await guest.close();
  });

  await test.step("member dashboard shows the cover", async () => {
    const { context: memberContext } = await newCollectedContext(browser);
    const member = await createRoleAccount(memberContext.request, "MEMBER");
    await signInViaApi(memberContext, member);
    const enroll = await memberContext.request.post(`/api/progress/courses/${created.courseId}/enroll`);
    expect([200, 201]).toContain(enroll.status());
    const memberPage = await memberContext.newPage();
    await memberPage.setViewportSize({ width: 1280, height: 900 });
    await memberPage.goto("/belajar");
    await expect(memberPage.locator(`img[src="/media/${assetId}"]`).first()).toBeVisible();
    await maybeScreenshot(memberPage, "s1-06-dasbor-sampul", testInfo.project.name);
    await memberContext.close();
  });

  await test.step("24b refused: the asset is a published cover", async () => {
    await page.goto(`/cms/media?q=${encodeURIComponent(coverName)}&aset=${assetId}`);
    const panel = page.getByRole("complementary", { name: "Detail aset" });
    await expect(panel.getByText("1 tempat")).toBeVisible();
    await maybeScreenshot(page, "s1-06-24a-dipakai-di", testInfo.project.name);
    await panel.getByRole("button", { name: "Hapus…" }).click();
    const dialog = page.getByRole("dialog", { name: "Gambar ini masih dipakai di 1 tempat" });
    await expect(dialog.getByText("SAMPUL · TERBIT")).toBeVisible();
    await expect(dialog.getByText("Ganti file")).toHaveCount(0);
    await maybeScreenshot(page, "s1-06-24b-ditolak", testInfo.project.name);
    await dialog.getByRole("button", { name: "Tutup" }).first().click();

    const api = await editorContext.request.delete(`/api/cms/media/${assetId}`);
    expect(api.status()).toBe(409);
    expect(((await api.json()) as { usages: unknown[] }).usages).toHaveLength(1);
  });

  await test.step("DRAFT cover released → 24b confirm → deleted", async () => {
    const draftAsset = await uploadViaApi(editorContext, `${t}-draf.png`);
    const draft = await createPublishableCourseViaApi(editorContext, `${t} Kursu Draf`);
    courseIds.push(draft.courseId);
    const set = await editorContext.request.put(`/api/cms/courses/${draft.courseId}/cover`, {
      data: { mediaId: draftAsset, altText: "Alt draf" },
    });
    expect(set.status()).toBe(200);
    expect((await editorContext.request.delete(`/api/cms/media/${draftAsset}`)).status()).toBe(409);

    await page.goto(`/cms/kursus/${draft.courseId}`);
    await page.getByRole("button", { name: "Lepas" }).click();
    await expect(page.getByRole("button", { name: "+ Pilih dari media" })).toBeVisible();
    // Review PR 164: "Lepas" left the DOM — focus goes to the empty block.
    await expect(page.getByRole("button", { name: "+ Pilih dari media" })).toBeFocused();

    await page.goto(`/cms/media?q=${encodeURIComponent(`${t}-draf`)}&aset=${draftAsset}`);
    await page.getByRole("complementary", { name: "Detail aset" }).getByRole("button", { name: "Hapus…" }).click();
    const confirm = page.getByRole("dialog", { name: "Hapus permanen dari penyimpanan?" });
    await maybeScreenshot(page, "s1-06-24b-konfirmasi", testInfo.project.name);
    await confirm.getByRole("button", { name: "Hapus" }).click();
    await expect(confirm).toBeHidden();
    await expect(page.getByText("Tidak ada aset yang cocok.")).toBeVisible();
    expect((await editorContext.request.get(`/media/${draftAsset}`)).status()).toBe(404);

    const audit = await withE2eDb(
      (sql) => sql`select count(*)::int as n from audit_logs
        where action = 'media.delete' and entity_id = ${draftAsset}`,
    );
    expect(audit[0]?.n).toBe(1);
  });

  await page.close();
});

test("izin & penyajian: aset ADMIN tanpa Hapus untuk EDITOR (403); /media 404", async () => {
  const t = randomToken("iz");
  const adminAsset = await uploadViaApi(adminContext, `${t}-admin.png`);

  const page = await editorContext.newPage();
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto(`/cms/media?q=${encodeURIComponent(t)}&aset=${adminAsset}`);
  const panel = page.getByRole("complementary", { name: "Detail aset" });
  await expect(panel.getByRole("heading", { name: `${t}-admin.png` })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Hapus…" })).toHaveCount(0);
  await expect(panel.getByRole("button", { name: "Simpan" })).toHaveCount(0);
  expect((await editorContext.request.delete(`/api/cms/media/${adminAsset}`)).status()).toBe(403);
  expect(
    (await editorContext.request.patch(`/api/cms/media/${adminAsset}`, { data: { altText: "x" } })).status(),
  ).toBe(403);
  await page.close();

  const random = await editorContext.request.get("/media/7d1f8a52-2b6c-4b8e-9a41-0c3e5f6a7b8c");
  expect(random.status()).toBe(404);
  expect(random.headers()["cache-control"]).toBe("no-store");
  expect((await editorContext.request.get("/media/bukan-uuid")).status()).toBe(404);

  const [video] = await withE2eDb(
    (sql) => sql`insert into media_assets (type, storage_key, filename, mime_type, size_bytes, uploaded_by)
      select 'VIDEO', ${`videos/2026/12/${crypto.randomUUID()}.mp4`}, ${`${t}.mp4`}, 'video/mp4', 10, uploaded_by
      from media_assets where id = ${adminAsset}
      returning id`,
  );
  expect((await editorContext.request.get(`/media/${video!.id}`)).status()).toBe(404);
});
