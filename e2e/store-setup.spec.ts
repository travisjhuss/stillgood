import { randomUUID } from "node:crypto";
import { expect, type Page } from "@playwright/test";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";
import { createSeller } from "./seller-account";
import { test } from "./test-with-own-address";

const STREET = "100 Example Street";

async function expectGoodPage(page: Page) {
  await expectNoAxeViolations(page);
  await expectNoSidewaysScroll(page);
  await expectLargeTouchTargets(page);
}

test("a new seller confirms their email, creates a store and edits it", async ({ page }) => {
  const tag = randomUUID().slice(0, 8);
  const storeName = `Moonrise Mercantile ${tag}`;
  const storePath = `/stores/moonrise-mercantile-${tag}`;
  await createSeller(page);
  await expectGoodPage(page);

  await page.getByLabel("Store name").fill(storeName);
  await expect(page.getByText(`Web address: ${storePath}.`)).toBeVisible();
  await page.getByLabel("Bio").fill("Suede, denim and odd treasures.");
  await page.getByLabel("Style tags").fill("Western, 70s");
  await page.getByLabel("Ship-from street address").fill(STREET);
  await page.getByLabel("City").fill("Chicago");
  await page.getByLabel("State").selectOption("Illinois");
  await page.getByLabel("ZIP code").fill("606");
  await page.getByRole("button", { name: "Create store" }).click();

  // One mistake keeps everything else that was typed.
  await expect(page.getByRole("link", { name: "Enter a 5 digit ZIP code." })).toBeVisible();
  await expect(page.getByLabel("State")).toHaveValue("IL");
  await expect(page.getByLabel("Store name")).toHaveValue(storeName);
  await expectGoodPage(page);

  await page.getByLabel("ZIP code").fill("60601");
  await page.getByRole("button", { name: "Create store" }).click();
  await expect(page).toHaveURL("/sell/store/style");
  await expectGoodPage(page);
  await page.getByRole("link", { name: "Skip for now" }).click();
  await expect(page).toHaveURL("/sell");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(storeName);
  await expectGoodPage(page);

  await page.getByRole("link", { name: "View your store" }).click();
  await expect(page).toHaveURL(storePath);
  await expect(page).toHaveTitle(`${storeName} | Stillgood`);
  await expect(page.getByRole("list", { name: "Style tags" }).getByRole("listitem")).toHaveText([
    "western",
    "70s",
  ]);
  await expect(page.getByRole("heading", { name: "Racks are empty" })).toBeVisible();
  expect(await page.content()).not.toContain(STREET);
  await expectGoodPage(page);

  await page.goto("/sell/store/edit");
  await page.getByLabel("Bio").fill("Now with boots.");
  await page.getByLabel("State").selectOption("Iowa");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Your changes are saved.")).toBeVisible();
  await expect(page.getByLabel("State")).toHaveValue("IA");
  await expectGoodPage(page);
  await page.goto(storePath);
  await expect(page.getByText("Now with boots.")).toBeVisible();
});

test("sends signed-out visitors to the right step", async ({ page }) => {
  for (const [path, destination] of [
    ["/sell", "/sell/account"],
    ["/sell/store", "/sign-in"],
    ["/sell/store/style", "/sign-in"],
    ["/sell/store/edit", "/sign-in"],
  ] as const) {
    await page.goto(path);
    await expect(page).toHaveURL(destination);
  }
});

test("shows page not found for a store that does not exist", async ({ page }) => {
  const response = await page.goto("/stores/no-such-store");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Page not found");
});
