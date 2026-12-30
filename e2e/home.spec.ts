import { expect, test } from "@playwright/test";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("shows the Stillgood heading", async ({ page }) => {
  await expect(page).toHaveTitle("Stillgood");
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toHaveText("Stillgood");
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
