// Menus & drawers per breakpoint (card A-19b §3). Each test derives its
// expectations from the PROJECT it runs in (widthSpecOf(testInfo.project.
// name) — unknown names throw), so a file is defined ONCE and every width
// project runs it against its own viewport. All presence checks go through
// ROLE locators: Playwright skips display:none elements there, so "visible"
// assertions are true visibility checks while hidden variants stay in the
// DOM (the two "Masuk" links, two "Menu akun" triggers, two "Menu CMS"
// navs). Exactly ONE visible "Menu CMS" nav is asserted per width; the DOM
// duplication count is an implementation detail (owner decision) and is
// NOT asserted.
import { createRoleAccount, expect, signInViaApi, test } from "../fixtures";
import {
  maybeScreenshot,
  openAccountDrawer,
  openAccountDropdown,
  openCmsDrawer,
  openGuestMenu,
  rectDelta,
  visibleCmsNav,
  waitForMemberHeader,
  widthSpecOf,
} from "./helpers";

test.describe("menu & drawer", () => {
  test("isi header tamu per lebar (Q41, D-08)", async ({ page }, testInfo) => {
    const spec = widthSpecOf(testInfo.project.name);
    await page.goto("/");

    // Scoped to <header>: the mobile menu's Masuk/Daftar links (when
    // portaled open) must not affect the header composition check.
    const header = page.locator("header");
    await expect(
      header.getByRole("link", { name: "Cari" }),
      "Cari ada di semua lebar",
    ).toBeVisible();

    const bukaMenu = header.getByRole("button", { name: "Buka menu" });
    await expect(bukaMenu, "Buka menu (hanya < 640)").toBeVisible({
      visible: spec.header.bukaMenu,
    });
    await expect(
      header.getByRole("link", { name: "Masuk", exact: true }),
      "Masuk (mulai 640)",
    ).toBeVisible({ visible: spec.header.masuk });
    await expect(
      header.getByRole("link", { name: "Daftar Gratis" }),
      "Daftar Gratis (hanya >= 1024)",
    ).toBeVisible({ visible: spec.header.daftarGratis });
  });

  test("menu ponsel tamu: ✕ di posisi ☰, Esc menutup & fokus kembali", async (
    { page },
    testInfo,
  ) => {
    const spec = widthSpecOf(testInfo.project.name);
    test.skip(!spec.header.bukaMenu, "hanya < 640 (project w360)");
    await page.goto("/");

    const buka = page.getByRole("button", { name: "Buka menu" });
    const bukaBox = await buka.boundingBox();
    await openGuestMenu(page);

    const tutup = page.getByRole("button", { name: "Tutup menu" });
    const tutupBox = await tutup.boundingBox();
    const delta = rectDelta(bukaBox!, tutupBox!);
    expect
      .soft(delta.dx, "Tutup menu di posisi Buka menu (dx <= 2)")
      .toBeLessThanOrEqual(2);
    expect
      .soft(delta.dy, "Tutup menu di posisi Buka menu (dy <= 2)")
      .toBeLessThanOrEqual(2);

    // 1d panel: the five main-nav rows + Masuk + Daftar Gratis.
    const nav = page.getByRole("navigation", { name: "Utama" });
    await expect(nav.getByRole("link")).toHaveCount(7);

    await page.keyboard.press("Escape");
    await expect(page.getByRole("dialog", { name: "Menu" })).toBeHidden();
    await expect(buka, "fokus kembali ke Buka menu").toBeFocused();
  });

  test("bottom nav 'Navigasi belajar' hanya < 768", async (
    { page, request },
    testInfo,
  ) => {
    const spec = widthSpecOf(testInfo.project.name);
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);
    await page.goto("/belajar");

    const bottomNav = page.getByRole("navigation", {
      name: "Navigasi belajar",
    });
    await expect(
      bottomNav,
      `bottom nav ${spec.bottomNav ? "ada" : "tidak ada"} @${testInfo.project.name}`,
    ).toBeVisible({ visible: spec.bottomNav });
    if (spec.bottomNav) {
      await expect(
        bottomNav.getByRole("link"),
        "Materi · Quiz · Progress",
      ).toHaveCount(3);
    }
  });

  test("MEMBER: tepat satu tombol 'Menu akun' terlihat", async (
    { page, request },
  ) => {
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);
    await page.goto("/belajar");
    await waitForMemberHeader(page);

    // Two triggers live in the DOM (dropdown `hidden sm:grid`, drawer
    // `sm:hidden`) — exactly one may be VISIBLE per width (PR #53).
    await expect(
      page.getByRole("button", { name: "Menu akun" }),
    ).toHaveCount(1);
  });

  // Card A9 §3.6 (STATUS 11 Nov): at 640–±660 the member header's five
  // nav links press against the Cari button. NOT fixed in A9a (owner
  // decision after CI: Linux font metrics leave 0px at 640 and 7.3px at
  // 650 even with tighter spacing — a design decision for round 2). 640
  // and 650 are therefore MEASURED only (annotation + "[header]" log line,
  // kept for round 2); 700 and 768 are asserted: no overlap and >= 8px
  // left. Header widths are set INSIDE the test (640/650 are not project
  // widths); it runs once, in w768. Guest geometry is reported only.
  const MIN_HEADER_GAP_PX = 8;
  const MEASURE_ONLY_WIDTHS = [640, 650];
  test("header member: 640/650 diukur; 700/768 nav ∩ Cari = ∅ dan sisa ≥ 8px", async (
    { page, request, browser },
    testInfo,
  ) => {
    test.skip(testInfo.project.name !== "w768", "sekali saja (project w768)");
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);
    const guest = await browser.newPage();

    // Measured from the RENDERED TEXT of the visible nav links (a Range
    // over each link's contents): at 640 the link and nav boxes report
    // "touching" (0px) while the glyphs of "Tentang" run on under the Cari
    // button — boxes alone miss the overlap.
    async function geometry(p: import("@playwright/test").Page) {
      const header = p.locator("header");
      const nav = await header
        .getByRole("navigation", { name: "Utama" })
        .evaluate((el) => {
          const rects: DOMRect[] = [];
          for (const link of Array.from(el.querySelectorAll("a"))) {
            if (link.getClientRects().length === 0) continue;
            const range = document.createRange();
            range.selectNodeContents(link);
            for (const r of Array.from(range.getClientRects())) {
              if (r.width > 0) rects.push(r);
            }
            rects.push(link.getBoundingClientRect());
          }
          const left = Math.min(...rects.map((r) => r.left));
          const right = Math.max(...rects.map((r) => r.right));
          const top = Math.min(...rects.map((r) => r.top));
          const bottom = Math.max(...rects.map((r) => r.bottom));
          return { x: left, y: top, width: right - left, height: bottom - top };
        });
      const cari = await header.getByRole("link", { name: "Cari" }).boundingBox();
      return { nav, cari: cari! };
    }
    const overlaps = (g: Awaited<ReturnType<typeof geometry>>) =>
      g.nav.x < g.cari.x + g.cari.width &&
      g.cari.x < g.nav.x + g.nav.width &&
      g.nav.y < g.cari.y + g.cari.height &&
      g.cari.y < g.nav.y + g.nav.height;

    try {
      for (const width of [640, 650, 700, 768]) {
        await test.step(`${width}px`, async () => {
          await page.setViewportSize({ width, height: 900 });
          await page.goto("/belajar");
          await waitForMemberHeader(page);
          await page.evaluate(() => document.fonts.ready);
          const member = await geometry(page);
          const gap = member.cari.x - (member.nav.x + member.nav.width);
          console.log(`[header] member @${width}: sisa nav→Cari ${gap.toFixed(1)}px`);
          testInfo.annotations.push({
            type: "header",
            description: `member @${width}: sisa nav→Cari ${gap.toFixed(1)}px`,
          });
          if (!MEASURE_ONLY_WIDTHS.includes(width)) {
            expect.soft(overlaps(member), `member @${width}: nav tidak menimpa Cari`).toBe(false);
            // Owner rule (A9 plan Q2): at least 8px must remain between
            // the last nav link and Cari — 0px (touching) is not "fits".
            expect
              .soft(gap, `member @${width}: sisa nav→Cari >= ${MIN_HEADER_GAP_PX}px`)
              .toBeGreaterThanOrEqual(MIN_HEADER_GAP_PX);
          }
          await maybeScreenshot(page, `header-member-${width}`, testInfo.project.name);

          await guest.setViewportSize({ width, height: 900 });
          await guest.goto("/");
          await guest.evaluate(() => document.fonts.ready);
          const g = await geometry(guest);
          testInfo.annotations.push({
            type: "header",
            description: `tamu @${width}: sisa nav→Cari ${(g.cari.x - (g.nav.x + g.nav.width)).toFixed(1)}px${overlaps(g) ? " (TUMPANG TINDIH)" : ""}`,
          });
        });
      }
    } finally {
      await guest.close();
    }
  });

  test("MEMBER: bentuk & perilaku menu akun", async ({ page, request }, testInfo) => {
    const spec = widthSpecOf(testInfo.project.name);
    const account = await createRoleAccount(request, "MEMBER");
    await signInViaApi(page.context(), account);
    await page.goto("/belajar");
    const trigger = page.getByRole("button", { name: "Menu akun" });
    await expect(trigger).toBeVisible();

    if (spec.account === "drawer") {
      // < 640: full-width drawer below the header; ✕ in the avatar slot.
      const triggerBox = await trigger.boundingBox();
      await openAccountDrawer(page);
      const close = page.getByRole("button", { name: "Tutup menu akun" });
      const closeBox = await close.boundingBox();
      const delta = rectDelta(triggerBox!, closeBox!);
      expect
        .soft(delta.dx, "Tutup menu akun di posisi avatar (dx <= 2)")
        .toBeLessThanOrEqual(2);
      expect
        .soft(delta.dy, "Tutup menu akun di posisi avatar (dy <= 2)")
        .toBeLessThanOrEqual(2);

      const viewport = page.viewportSize()!;
      const panel = page.getByRole("dialog", { name: "Menu akun" });
      const panelBox = await panel.boundingBox();
      expect
        .soft(Math.round(panelBox!.width), "drawer selebar viewport")
        .toBe(viewport.width);
      expect.soft(Math.round(panelBox!.x)).toBe(0);

      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
      await expect(trigger, "fokus kembali ke pemicu").toBeFocused();
    } else {
      if (spec.account === "dropdown-pill") {
        // >= 1024: the trigger is a pill carrying the display name.
        const triggerText = (await trigger.innerText()).trim();
        expect(triggerText, "pil nama berisi nama tampilan").toContain(
          account.name,
        );
      }

      // 640–1023 AND >= 1024: dropdown right-aligned under its trigger
      // (align="end", sideOffset 6; tolerance <= 2px — owner decision).
      // The A-14b bug (panel parked at x=0) violates both.
      const triggerBox = await trigger.boundingBox();
      await openAccountDropdown(page);
      const panel = page.getByRole("menu");
      await expect(panel).toBeVisible();
      // "Keluar" visible does NOT imply positioned: the Radix popper keeps
      // the panel at translate(0, -200%) ("keep off the page when
      // measuring") until floating-ui's first update lands — a boundingBox()
      // taken in that same layout pass sees the parked panel. Poll for the
      // settled position instead; the <= 2px tolerance itself is unchanged.
      await expect
        .poll(
          async () => {
            const panelBox = await panel.boundingBox();
            return Math.abs(
              panelBox!.x + panelBox!.width - (triggerBox!.x + triggerBox!.width),
            );
          },
          { message: "panel rata kanan dengan pemicu (<= 2px)" },
        )
        .toBeLessThanOrEqual(2);
      const panelBox = await panel.boundingBox();
      expect
        .soft(
          Math.abs(panelBox!.y - (triggerBox!.y + triggerBox!.height + 6)),
          "panel 6px di bawah pemicu (<= 2px)",
        )
        .toBeLessThanOrEqual(2);

      await page.keyboard.press("Escape");
      await expect(panel).toBeHidden();
      await expect(trigger, "fokus kembali ke pemicu").toBeFocused();
    }
  });

  test("CMS: satu nav 'Menu CMS' terlihat, bentuk sesuai lebar", async ({
    page,
    request,
  }, testInfo) => {
    const spec = widthSpecOf(testInfo.project.name);
    const account = await createRoleAccount(request, "EDITOR");
    await signInViaApi(page.context(), account);
    await page.goto("/cms");

    if (spec.cms === "bar") {
      // Closed: zero visible "Menu CMS" navs (sidebar & rail hidden,
      // drawer closed). The bar trigger is visible.
      await expect(visibleCmsNav(page)).toHaveCount(0);
      const buka = page.getByRole("button", { name: "Buka menu CMS" });
      await expect(buka).toBeVisible();

      const bukaBox = await buka.boundingBox();
      await openCmsDrawer(page);
      const tutup = page.getByRole("button", { name: "Tutup menu CMS" });
      const tutupBox = await tutup.boundingBox();
      const delta = rectDelta(bukaBox!, tutupBox!);
      expect
        .soft(delta.dx, "Tutup menu CMS di posisi Buka menu CMS (dx <= 2)")
        .toBeLessThanOrEqual(2);
      expect
        .soft(delta.dy, "Tutup menu CMS di posisi Buka menu CMS (dy <= 2)")
        .toBeLessThanOrEqual(2);
      await expect(visibleCmsNav(page), "nav drawer terlihat").toHaveCount(1);

      await page.keyboard.press("Escape");
      await expect(
        page.getByRole("dialog", { name: "Menu CMS" }),
      ).toBeHidden();
      await expect(buka, "fokus kembali ke pemicu").toBeFocused();
    } else {
      // Rail (640–1023) / sidebar (>= 1024): exactly one visible nav.
      await expect(visibleCmsNav(page)).toHaveCount(1);

      // Exact widths (owner decision): getBoundingClientRect includes the
      // 1px right border — 73 (rail = 72 + border) / 249 (sidebar = 248 +
      // border). No tolerance.
      const aside = visibleCmsNav(page).locator("xpath=ancestor::aside[1]");
      const box = await aside.boundingBox();
      const expected = spec.cms === "rail" ? 73 : 249;
      expect(Math.round(box!.width), `${spec.cms} width`).toBe(expected);

      if (spec.cms === "rail") {
        // Labels live in tooltips, shown on focus (hover AND keyboard).
        const firstLink = visibleCmsNav(page).getByRole("link").first();
        await firstLink.focus();
        const label = await firstLink.getAttribute("aria-label");
        await expect(
          page.getByRole("tooltip", { name: label ?? "" }),
          `tooltip "${label}" saat fokus`,
        ).toBeVisible();
      }
    }
  });
});

// Drawer taller than the screen (card §3, viewport 360×640): the drawer
// must actually overflow first (a drawer that fits makes the scroll below
// prove nothing), then the pinned ✕ cover row AND the scrolled-to Keluar
// must both be in the viewport after scrolling. Runs in w360 only.
test.describe("drawer lebih tinggi dari layar (360×640)", () => {
  for (const [label, role, open] of [
    ["drawer akun", "MEMBER", openAccountDrawer],
    ["drawer CMS", "EDITOR", openCmsDrawer],
  ] as const) {
    test(`${label}: meluap, Keluar & baris ✕ terlihat setelah gulir`, async ({
      page,
      request,
    }, testInfo) => {
      test.skip(testInfo.project.name !== "w360", "viewport khusus 360×640 (kartu §3)");
      test.info().annotations.push({
        type: "note",
        description: "viewport khusus 360×640 (kartu §3)",
      });
      await page.setViewportSize({ width: 360, height: 640 });
      const account = await createRoleAccount(request, role);
      await signInViaApi(page.context(), account);
      await page.goto(role === "MEMBER" ? "/belajar" : "/cms");
      await open(page);

      // Premise guard: the dialog's scroll area (div.overflow-y-auto) must
      // overflow at 640 — otherwise this test scrolls nothing and must
      // fail loudly instead of passing vacuously.
      const dialog = page.getByRole("dialog", {
        name: label === "drawer akun" ? "Menu akun" : "Menu CMS",
      });
      const overflow = await dialog.evaluate((el) => {
        const scroller = el.querySelector<HTMLElement>("div.overflow-y-auto");
        return scroller
          ? {
              scrollHeight: scroller.scrollHeight,
              clientHeight: scroller.clientHeight,
            }
          : null;
      });
      expect(overflow, `${label}: area gulir ditemukan`).not.toBeNull();
      expect(
        overflow!.scrollHeight,
        `${label}: isi meluap di 640 (scrollHeight ${overflow!.scrollHeight} > clientHeight ${overflow!.clientHeight})`,
      ).toBeGreaterThan(overflow!.clientHeight);
      test.info().annotations.push({
        type: "note",
        description: `${label} @360×640: scrollHeight ${overflow!.scrollHeight}px > clientHeight ${overflow!.clientHeight}px`,
      });

      const keluar = page.getByRole("button", { name: "Keluar" });
      await keluar.scrollIntoViewIfNeeded();
      // The scroll must actually have happened — against an unscrolled
      // drawer the ✕ row below would pass trivially (it is pinned
      // outside the scroll area). Same scroller as the premise above.
      const scroller = dialog.locator("div.overflow-y-auto").first();
      const scrollTop = await scroller.evaluate((el) => el.scrollTop);
      expect(
        scrollTop,
        `${label}: area gulir benar-benar tergulir (scrollTop ${scrollTop} > 0)`,
      ).toBeGreaterThan(0);
      // ratio 1 = fully visible; the default ratio 0 passes on a 1px
      // sliver of the row.
      await expect(keluar, "Keluar terlihat penuh setelah gulir").toBeInViewport(
        { ratio: 1 },
      );
      const close = page.getByRole("button", {
        name: label === "drawer akun" ? "Tutup menu akun" : "Tutup menu CMS",
      });
      await expect(close, "✕ tetap terlihat penuh setelah gulir").toBeInViewport(
        { ratio: 1 },
      );
    });
  }
});
