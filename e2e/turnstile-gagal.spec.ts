// A9c-3 — Turnstile failure feedback on /masuk. No build or config change:
// the Cloudflare script request is intercepted per test (page.route), so the
// real "always pass" test sitekey stays in place for every other spec. The
// form is never submitted here.
import { expect, test } from "@playwright/test";

const TURNSTILE_URL = "https://challenges.cloudflare.com/turnstile/**";
const COPY =
  "Verifikasi keamanan gagal. Pastikan jam HP diatur otomatis dan koneksi stabil, lalu coba lagi.";

const STUB_API = `
window.__resets = 0;
window.turnstile = {
  render(el, o) {
    window.__opts = o;
    o["error-callback"]("300030");
    return "stub-widget";
  },
  reset() {
    window.__resets++;
    window.__opts.callback("stub-token");
  },
  remove() {},
};
`;

const VIEWPORTS = [
  { width: 360, height: 800 },
  { width: 1280, height: 800 },
];

test.describe("Turnstile gagal di /masuk (A9c-3)", () => {
  test("script diblokir → Banner + Coba lagi, form tetap terkunci", async ({
    page,
  }, testInfo) => {
    await page.route(TURNSTILE_URL, (route) => route.abort());
    await page.goto("/masuk");
    await page.getByLabel("Email").fill("peserta@example.com");

    const alert = page.getByRole("alert").filter({ hasText: COPY });
    await expect(alert).toBeVisible();
    const retry = alert.getByRole("button", { name: "Coba lagi" });
    await expect(retry).toBeVisible();
    expect((await retry.boundingBox())!.height).toBeGreaterThanOrEqual(44);
    await expect(
      page.getByRole("button", { name: "Masuk", exact: true }),
    ).toHaveAttribute("aria-disabled", "true");

    // The retry loads the script again; it still fails → same Banner stays
    // and the typed email is NOT lost (no page reload).
    await retry.click();
    await expect(alert).toBeVisible();
    await expect(page.getByLabel("Email")).toHaveValue("peserta@example.com");

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.screenshot({
        path: testInfo.outputPath(`script-gagal-${vp.width}.png`),
        fullPage: true,
      });
    }
  });

  test("widget error 300030 → Banner + kode → Coba lagi → reset sekali, tombol aktif", async ({
    page,
  }, testInfo) => {
    await page.route(TURNSTILE_URL, (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/javascript",
        body: STUB_API,
      }),
    );
    await page.goto("/masuk");

    const alert = page.getByRole("alert").filter({ hasText: COPY });
    await expect(alert).toBeVisible();
    await expect(page.getByText("Kode: 300030")).toBeVisible();
    const submit = page.getByRole("button", { name: "Masuk", exact: true });
    await expect(submit).toHaveAttribute("aria-disabled", "true");

    for (const vp of VIEWPORTS) {
      await page.setViewportSize(vp);
      await page.screenshot({
        path: testInfo.outputPath(`widget-error-${vp.width}.png`),
        fullPage: true,
      });
    }

    await alert.getByRole("button", { name: "Coba lagi" }).click();
    await expect(alert).toHaveCount(0);
    await expect(page.getByText(/Kode:/)).toHaveCount(0);
    expect(
      await page.evaluate(() => (window as unknown as { __resets: number }).__resets),
    ).toBe(1);
    await expect(submit).not.toHaveAttribute("aria-disabled", "true");
  });
});
