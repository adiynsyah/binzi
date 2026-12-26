// Card S6-05 e2e (b)–(d); (a) reads e-mail, so it lives in
// email-flows.spec.ts (card A-19 §3).
// (b) an account that was never asked (consent pair null — every account
//     that existed before migration 0005) sees the /belajar question,
//     answers "Tidak", the card stays gone after a reload, /profil shows
//     the box unticked, and ticking + saving there is stored;
// (c) the four public pages without a session: 200, h1, indexable,
//     canonical, keyboard-focusable internal + mailto links, no CSP
//     violation (the `page` fixture), /tentang's JSON-LD, and no
//     horizontal scroll at 360/768/1280. axe at every width project runs
//     in e2e/layout/axe.spec.ts (GUEST_PAGES lists all four);
// (d) the S&K link on /daftar opens a NEW tab and the typed values stay.
//
// Root spec → chromium project only. Every test signs its own fresh
// MEMBER (@example.com, runtime password) — accounts made through the
// real sign-up endpoint start at false + time, so (b) clears the pair in
// the e2e database to stand in for a pre-0005 account.
import { expect } from "@playwright/test";

import {
  createRoleAccount,
  signInViaApi,
  test,
  uniqueEmail,
  withE2eDb,
} from "./fixtures";
import { expectNoHorizontalScroll, maybeScreenshot } from "./layout/helpers";

const QUESTION = "Bantu penelitian gizi BINZI?";
const RESEARCH_BOX = /Boleh pakai data belajar saya/;

async function consentOf(email: string) {
  return withE2eDb(async (sql) => {
    const rows = await sql<
      { research_consent: boolean | null; research_consent_at: Date | null }[]
    >`select research_consent, research_consent_at from users where email = ${email}`;
    return rows[0];
  });
}

test("(b) never-asked account: question → Tidak → gone after reload → /profil unticked → tick + save", async ({
  page,
}) => {
  const account = await createRoleAccount(page.request, "MEMBER");
  // Real sign-up stored false + time; null/null = an account from before
  // migration 0005 (and every Google sign-up).
  await withE2eDb(
    (sql) => sql`
      update users set research_consent = null, research_consent_at = null
      where email = ${account.email}
    `,
  );
  await signInViaApi(page.context(), account);

  await page.goto("/belajar");
  const question = page.getByRole("region", { name: QUESTION });
  await expect(question).toBeVisible();
  await question.getByRole("button", { name: "Tidak" }).click();
  await expect(question).toHaveCount(0);

  await page.reload();
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: QUESTION })).toHaveCount(0);
  const afterNo = await consentOf(account.email);
  expect(afterNo?.research_consent).toBe(false);
  expect(afterNo?.research_consent_at).not.toBeNull();

  await page.goto("/profil");
  const box = page.getByRole("checkbox", { name: RESEARCH_BOX });
  await expect(box).toHaveAttribute("aria-checked", "false");
  await expect(page.getByText(/^Terakhir diubah /)).toBeVisible();

  await box.click();
  await page
    .getByRole("region", { name: "Penelitian" })
    .getByRole("button", { name: "Simpan perubahan" })
    .click();
  await expect(page.getByText("Pilihan penelitian disimpan.")).toBeVisible();

  await page.reload();
  await expect(
    page.getByRole("checkbox", { name: RESEARCH_BOX }),
  ).toHaveAttribute("aria-checked", "true");
  const afterYes = await consentOf(account.email);
  expect(afterYes?.research_consent).toBe(true);
  expect(afterYes!.research_consent_at!.getTime()).toBeGreaterThan(
    afterNo!.research_consent_at!.getTime(),
  );
});

const PUBLIC_PAGES: readonly { path: string; h1: string }[] = [
  { path: "/tentang", h1: "Apa itu BINZI" },
  { path: "/syarat-ketentuan", h1: "Syarat & Ketentuan" },
  { path: "/kebijakan-privasi", h1: "Kebijakan Privasi" },
  { path: "/disclaimer", h1: "Disclaimer medis" },
];

test("(c) four public pages: 200, h1, indexable, canonical, focusable links, 360/768/1280", async ({
  page,
}, testInfo) => {
  for (const { path, h1 } of PUBLIC_PAGES) {
    await page.setViewportSize({ width: 1280, height: 900 });
    const response = await page.goto(path);
    expect(response?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { level: 1, name: h1 })).toBeVisible();

    // Indexable: no robots noindex (the S5-01 stubs had one).
    const robots = page.locator('meta[name="robots"]');
    if ((await robots.count()) > 0) {
      await expect(robots, `${path}: robots`).not.toHaveAttribute(
        "content",
        /noindex/,
      );
    }
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      `https://binzi.id${path}`,
    );
    await expect(page.locator('meta[name="description"]')).toHaveAttribute(
      "content",
      /\S/,
    );

    // The contact mailbox is a real, keyboard-focusable link.
    const mail = page.locator("main a[href='mailto:halo@binzi.id']").first();
    await mail.focus();
    await expect(mail).toBeFocused();

    for (const width of [360, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await expectNoHorizontalScroll(page, `${path} @${width}`);
      await maybeScreenshot(
        page,
        `s6-05${path.replace(/\//g, "-")}-w${width}`,
        testInfo.project.name,
      );
    }
  }

  // Internal links in a sentence reach the keyboard too (S&K §1).
  await page.goto("/syarat-ketentuan");
  const privacyLink = page
    .locator("main section")
    .first()
    .getByRole("link", { name: "Kebijakan Privasi" });
  await privacyLink.focus();
  await expect(privacyLink).toBeFocused();
  await privacyLink.press("Enter");
  await expect(page).toHaveURL(/\/kebijakan-privasi$/);

  // /tentang: Organization + Person JSON-LD, parseable, `<` never raw.
  await page.goto("/tentang");
  const raw = await page
    .locator('script[type="application/ld+json"]')
    .textContent();
  expect(raw).not.toContain("<");
  const jsonLd = JSON.parse(raw ?? "{}") as {
    "@graph": { "@type": string; name: string }[];
  };
  expect(jsonLd["@graph"].map((node) => node["@type"])).toEqual([
    "Organization",
    "Person",
  ]);
});

test("(d) the S&K link on /daftar opens a new tab and the form keeps its values", async ({
  page,
}) => {
  const email = uniqueEmail("legal-tab");
  await page.goto("/daftar");
  await page.getByLabel("Nama lengkap").fill("E2E Tab Baru");
  await page.getByLabel("Email").fill(email);

  const [popup] = await Promise.all([
    page.context().waitForEvent("page"),
    page.getByRole("link", { name: "Syarat & Ketentuan" }).click(),
  ]);
  await popup.waitForLoadState();
  await expect(popup).toHaveURL(/\/syarat-ketentuan$/);
  await expect(
    popup.getByRole("heading", { level: 1, name: "Syarat & Ketentuan" }),
  ).toBeVisible();
  await popup.close();

  await expect(page).toHaveURL(/\/daftar$/);
  await expect(page.getByLabel("Nama lengkap")).toHaveValue("E2E Tab Baru");
  await expect(page.getByLabel("Email")).toHaveValue(email);
});
