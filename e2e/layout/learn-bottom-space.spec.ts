// (learn) bottom breathing room at >= 768 (card A9 §3.1): the bottom nav is
// gone from 768 up, and the last card used to touch the document's bottom
// edge (`md:pb-0`). The distance from the bottom of <main>'s last child to
// the bottom of the document must be >= 24px at 768 and 1280.
//
// The viewport is made SHORT (400px tall, project width kept) so the page
// content is always taller than the screen: <main> is flex-1, and on a
// short page its stretch alone would hide a missing padding.
import { createRoleAccount, expect, signInViaApi, test } from "../fixtures";
import { maybeScreenshot, waitStableForMeasure, widthSpecOf } from "./helpers";

const MIN_GAP_PX = 24;

test("(learn) ≥ 768: ruang bawah ≥ 24px di /profil dan /belajar", async (
  { page, request },
  testInfo,
) => {
  const { width } = widthSpecOf(testInfo.project.name).viewport;
  test.skip(width !== 768 && width !== 1280, "kartu A9 §3.1: 768 dan 1280");
  await page.setViewportSize({ width, height: 400 });

  const account = await createRoleAccount(request, "MEMBER");
  await signInViaApi(page.context(), account);

  for (const path of ["/profil", "/belajar"]) {
    await test.step(path, async () => {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await waitStableForMeasure(page);
      const m = await page.evaluate(() => {
        const main = document.getElementById("konten-utama")!;
        const last = main.lastElementChild!;
        const lastBottom = last.getBoundingClientRect().bottom + window.scrollY;
        return {
          lastBottom,
          docHeight: document.documentElement.scrollHeight,
          viewport: window.innerHeight,
        };
      });
      expect(
        m.docHeight,
        `${path}: isi lebih tinggi dari viewport (tes bermakna)`,
      ).toBeGreaterThan(m.viewport);
      expect.soft(
        m.docHeight - m.lastBottom,
        `${path} @${width}: jarak elemen terakhir <main> ke dasar dokumen >= ${MIN_GAP_PX}`,
      ).toBeGreaterThanOrEqual(MIN_GAP_PX);
      await maybeScreenshot(page, `learn-bawah${path}`, testInfo.project.name);
    });
  }
});
