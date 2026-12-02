// Negative/positive tests for the touch-target helper itself (card A9 §2.1,
// mutation 1): the sub-pixel tolerance must absorb float noise (43.99999…px
// passes) but never a real 1px shortfall (43px fails). Static markup via
// setContent — no server state involved. w360 only: the helper is
// width-independent, one project proves it.
import { expect, test } from "../fixtures";
import { expectTouchTarget, widthSpecOf } from "./helpers";

test.describe("expectTouchTarget (helper)", () => {
  test.beforeEach(async ({ page }, testInfo) => {
    test.skip(
      widthSpecOf(testInfo.project.name).viewport.width !== 360,
      "helper test runs once (w360)",
    );
    await page.setContent(`
      <div id="short" style="width:43px;height:43px"></div>
      <div id="noise" style="width:44px;height:44px;transform:scale(0.9999999);transform-origin:0 0"></div>
      <div id="exact" style="width:44px;height:44px"></div>
    `);
  });

  test("43px box → rejected (width and height)", async ({ page }) => {
    await expect(
      expectTouchTarget(page.locator("#short"), "kotak 43px"),
    ).rejects.toThrow(/kotak 43px: width >= 44/);
  });

  test("43px height only → rejected", async ({ page }) => {
    await page.locator("#short").evaluate((el) => {
      (el as HTMLElement).style.width = "60px";
    });
    await expect(
      expectTouchTarget(page.locator("#short"), "tinggi 43px"),
    ).rejects.toThrow(/tinggi 43px: height >= 44/);
  });

  // Layout snaps widths to 1/64px, so the CI shape (43.99999…, a float
  // from a transform) is reproduced with a near-1 scale, not a CSS width.
  test("43.99999…px (sub-pixel noise) and 44px → accepted", async ({ page }) => {
    const box = await page.locator("#noise").boundingBox();
    expect(box!.width, "noise box is really below 44").toBeLessThan(44);
    await expectTouchTarget(page.locator("#noise"), "kotak 43.99999px");
    await expectTouchTarget(page.locator("#exact"), "kotak 44px");
  });
});
