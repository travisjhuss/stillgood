import { expect, test } from "@playwright/test";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";

const PHONE_MAX_WIDTH = 767;
const MIN_HEADER_GAP_PX = 8;
/** More presses than the drawer has controls, so focus has to go all the way around. */
const TAB_PRESSES = 12;

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test.describe("on a phone", () => {
  test.skip(({ viewport }) => (viewport?.width ?? 0) > PHONE_MAX_WIDTH, "The menu is phone only");

  test.beforeEach(async ({ page }) => {
    await page.getByRole("button", { name: "Menu", exact: true }).click();
  });

  test("lists every main page and marks the current one", async ({ page }) => {
    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu.getByRole("link")).toHaveText(["Shop", "Stores", "Sell", "Sign in", "Help"]);
    await expect(menu.getByRole("link", { name: "Shop" })).toHaveAttribute("aria-current", "page");
    await expectNoAxeViolations(page);
    await expectNoSidewaysScroll(page);
    await expectLargeTouchTargets(page);
  });

  test("moves focus in and never lets it reach the page behind", async ({ page }) => {
    await expect(page.getByRole("button", { name: "Close menu" })).toBeFocused();
    for (let press = 0; press < TAB_PRESSES; press += 1) {
      await page.keyboard.press("Tab");
      const focusedBehind = await page.evaluate(() => {
        const focused = document.activeElement;
        // The body has focus while the browser's own toolbar does.
        return focused !== document.body && !focused?.closest("dialog");
      });
      expect(focusedBehind).toBe(false);
    }
  });

  for (const [name, close] of [
    ["Escape", "key"],
    ["the close button", "button"],
    ["a tap on the backdrop", "backdrop"],
  ] as const) {
    test(`closes with ${name} and returns focus`, async ({ page }) => {
      if (close === "key") await page.keyboard.press("Escape");
      if (close === "button") await page.getByRole("button", { name: "Close menu" }).click();
      if (close === "backdrop") await page.mouse.click(310, 400);
      await expect(page.getByRole("dialog")).toBeHidden();
      await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeFocused();
    });
  }

  test("closes when a link is followed", async ({ page }) => {
    await page.getByRole("dialog").getByRole("link", { name: "Sign in" }).click();
    await expect(page).toHaveURL("/sign-in");
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("closes if the screen becomes wide", async ({ page }) => {
    await page.setViewportSize({ width: 1024, height: 700 });
    await expect(page.locator("dialog[open]")).toHaveCount(0);
  });

  test("slides in only if motion is welcome", async ({ page }) => {
    const readAnimation = () =>
      page.getByRole("dialog").evaluate((menu) => getComputedStyle(menu).animationName);
    expect(await readAnimation()).toBe("site-menu-in");
    await page.emulateMedia({ reducedMotion: "reduce" });
    expect(await readAnimation()).toBe("none");
  });
});

test("keeps clear of the marketplace name", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) > PHONE_MAX_WIDTH, "The menu is phone only");
  const button = await page.getByRole("button", { name: "Menu", exact: true }).boundingBox();
  const name = await page.getByRole("link", { name: "Stillgood" }).boundingBox();
  const gap = (name?.x ?? 0) - ((button?.x ?? 0) + (button?.width ?? 0));
  expect(gap).toBeGreaterThanOrEqual(MIN_HEADER_GAP_PX);
});

test("is not needed on a desktop", async ({ page, viewport }) => {
  test.skip((viewport?.width ?? 0) <= PHONE_MAX_WIDTH, "Phones have the menu");
  await expect(page.getByRole("button", { name: "Menu", exact: true })).toBeHidden();
});
