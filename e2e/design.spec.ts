import { expect, test } from "@playwright/test";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";

test.beforeEach(async ({ page }) => {
  await page.goto("/design");
});

test("shows the design basics and stays out of search engines", async ({ page }) => {
  await expect(page).toHaveTitle("Design basics | Stillgood");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Design basics");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex");
});

test("has no automatically detectable accessibility problems", async ({ page }) => {
  await expectNoAxeViolations(page);
});

test("does not scroll sideways", async ({ page }) => {
  await expectNoSidewaysScroll(page);
});

test("has large enough touch targets", async ({ page }) => {
  await expectLargeTouchTargets(page);
});

test("uses Jost", async ({ page }) => {
  const loaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].some((font) => font.family === "Jost" && font.status === "loaded");
  });
  expect(loaded).toBe(true);
});

test("shows the header links drawn for this screen size", async ({ page, viewport }) => {
  const isDesktop = (viewport?.width ?? 0) >= 768;
  const nav = page.getByRole("navigation", { name: "Main" });
  const expected = isDesktop
    ? ["Shop", "Stores", "Stillgood", "Sell", "Sign in"]
    : ["Shop", "Stillgood", "Sell"];
  await expect(nav.getByRole("link").filter({ visible: true })).toHaveText(expected);
});

test("lets keyboard users skip the header", async ({ page }) => {
  await page.keyboard.press("Tab");
  const skipLink = page.getByRole("link", { name: "Skip to content" });
  await expect(skipLink).toBeFocused();
  expect((await skipLink.boundingBox())?.height).toBeGreaterThanOrEqual(44);

  await page.keyboard.press("Enter");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Preview" })).toBeFocused();
});

test("shows a focus ring on buttons and fields", async ({ page }) => {
  await page.getByRole("button", { name: "Preview" }).focus();
  await page.keyboard.press("Tab");
  await expect(page.getByRole("button", { name: "Save draft" })).toHaveCSS("outline-style", "solid");

  const email = page.locator("#checkout-email");
  await email.focus();
  await expect(email).toHaveCSS("outline-style", "solid");
  await expect(email).toHaveCSS("outline-width", "2px");
});

test("links each form error to its field", async ({ page }) => {
  const zip = page.locator("#error-zip");
  await expect(zip).toHaveAttribute("aria-invalid", "true");
  await expect(zip).toHaveAccessibleName("ZIP code");
  await expect(zip).toHaveAccessibleDescription(/Enter a 5 digit ZIP code\./);

  await page.getByRole("link", { name: "Enter a 5 digit ZIP code" }).click();
  await expect(zip).toBeFocused();
});
