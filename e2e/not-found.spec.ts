import { expect, test } from "@playwright/test";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";

test("explains a missing page and links back to the shop", async ({ page }) => {
  const response = await page.goto("/no-such-page");
  expect(response?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found | Stillgood");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");

  await expectNoAxeViolations(page);
  await expectNoSidewaysScroll(page);
  await expectLargeTouchTargets(page);

  await page.getByRole("link", { name: "Back to shop" }).click();
  await expect(page).toHaveURL("/");
});
