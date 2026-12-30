import { expect, test } from "@playwright/test";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";

test("shows the shop with every category", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle("Stillgood");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Shop");
  await expect(
    page.getByRole("navigation", { name: "Categories" }).getByRole("link"),
  ).toHaveText(["All", "Outerwear", "Tops", "Denim", "Bottoms", "Dresses", "Shoes", "Accessories"]);
});

test("explains when nothing matches and offers a way back", async ({ page }) => {
  await page.goto("/?q=velvetcapenobodyhas&category=dresses");
  await expect(page.getByRole("heading", { name: "Nothing matches yet" })).toBeVisible();
  await expectNoAxeViolations(page);
  await expectNoSidewaysScroll(page);
  await expectLargeTouchTargets(page);

  await page.getByRole("link", { name: "Clear search" }).click();
  await expect(page).toHaveURL("/?category=dresses");
});

test("keeps the search and category when filters change", async ({ page }) => {
  await page.goto("/?q=coat&category=dresses");
  await page.getByText("Filter and sort").click();
  await expectNoAxeViolations(page);
  await expectNoSidewaysScroll(page);
  await expectLargeTouchTargets(page);

  await page.getByRole("group", { name: "Waist, inches" }).getByLabel("From").fill("28");
  await page.getByLabel("Era").selectOption("1970s");
  await page.getByRole("button", { name: "Show items" }).click();
  await expect(page.getByText("Filter and sort (2)")).toBeVisible();
  const address = new URL(page.url()).searchParams;
  expect(address.get("q")).toBe("coat");
  expect(address.get("category")).toBe("dresses");

  // Another category has other measurements, so only the era stays.
  await page.getByRole("link", { name: "Tops" }).click();
  await expect(page.getByText("Filter and sort (1)")).toBeVisible();
});

test("works without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Search" }).fill("coat");
  await page.getByRole("button", { name: "Search" }).click();
  await expect(page).toHaveURL(/[?&]q=coat/);
  await context.close();
});
