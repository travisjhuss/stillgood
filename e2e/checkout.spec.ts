import { expect, type Browser, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { listings } from "@/db/schema";
import { passMinutes } from "@/features/checkout/testing/buyers";
import { addItems, addPayment } from "./checkout-states";
import { expectLargeTouchTargets, expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";
import { createSeller } from "./seller-account";
import { test } from "./test-with-own-address";

// These tests need no Stripe keys, so the card fields stay empty. The rules about payments
// are tested in src/features/checkout with a stand-in for Stripe.

async function expectGoodPage(page: Page) {
  await expectNoAxeViolations(page);
  await expectNoSidewaysScroll(page);
  await expectLargeTouchTargets(page);
}

const heading = (page: Page) => page.getByRole("heading", { level: 1 });

/** Adds an item and presses Buy now. */
async function holdItem(page: Page, browser: Browser) {
  const [item] = await addItems(browser);
  if (!item) throw new Error("The item is missing.");
  await page.goto(`/items/${item.id}`);
  await page.getByRole("button", { name: "Buy now" }).click();
  await expect(page).toHaveURL(`/checkout/${item.id}`);
  return item;
}

test("a guest holds an item, and others see that it is taken", async ({ page, browser }) => {
  const item = await holdItem(page, browser);
  await expect(heading(page)).toHaveText("Checkout");
  await expect(page.getByText("Held for you for 10 minutes.")).toBeVisible();
  await expect(page.getByRole("timer")).toHaveText(/^(10:00|9:\d\d)$/);
  await expect(page.getByText("4242 4242 4242 4242")).toBeVisible();
  await expect(page.getByRole("button", { name: "Pay $96.00" })).toBeVisible();
  await expect(page.getByText("Payments are not set up on this computer.")).toBeVisible();
  await expectGoodPage(page);

  // Going back to the item leads to the same checkout, without a new clock.
  await page.goto(`/items/${item.id}`);
  await expectGoodPage(page);
  await page.getByRole("link", { name: "Continue checkout" }).click();
  await expect(heading(page)).toHaveText("Checkout");

  const visitorContext = await browser.newContext({ viewport: page.viewportSize() });
  const visitor = await visitorContext.newPage();
  await visitor.goto(`/items/${item.id}`);
  await expect(visitor.getByText("Someone is checking out with this.")).toBeVisible();
  await expect(visitor.getByRole("button", { name: "Buy now" })).toHaveCount(0);
  await expectGoodPage(visitor);
  await visitor.goto(`/checkout/${item.id}`);
  await expect(heading(visitor)).toHaveText("Hang on");
  await expectGoodPage(visitor);
  await visitorContext.close();
});

test("the form lists what is missing and keeps what was typed", async ({ page, browser }) => {
  await holdItem(page, browser);
  await page.getByLabel("Email").fill("buyer@example.com");
  await page.getByRole("button", { name: "Pay $96.00" }).click();
  await expect(page.getByRole("alert").getByRole("link").first()).toBeVisible();
  await expect(page.getByLabel("Email")).toHaveValue("buyer@example.com");
  await expectGoodPage(page);
  await page.getByRole("link", { name: "Enter your full name." }).click();
  await expect(page.getByLabel("Full name")).toBeFocused();

  await page.getByLabel("Full name").fill("Test Buyer");
  await page.getByLabel("Street address").fill("200 Sample Avenue");
  await page.getByLabel("City").fill("Austin");
  await page.getByLabel("State").selectOption("TX");
  await page.getByLabel("ZIP").fill("78701");
  await page.getByRole("button", { name: "Pay $96.00" }).click();
  await expect(page.getByText("You cannot pay yet.")).toBeVisible();
  // The details were saved, so a reload does not lose them.
  await page.reload();
  await expect(page.getByLabel("Street address")).toHaveValue("200 Sample Avenue");
});

test("the hold warns at 2 minutes, extends once and then ends by itself", async ({
  page,
  browser,
}) => {
  const item = await holdItem(page, browser);
  await passMinutes(item.id, 8);
  await page.reload();
  await expect(page.getByRole("status").getByText("2 minutes left to pay.")).toBeAttached();
  await expectGoodPage(page);

  await page.getByRole("button", { name: "Add 10 more minutes" }).click();
  await expect(page.getByRole("timer")).toHaveText(/^1[01]:\d\d$/);
  await expect(page.getByRole("status").getByText("10 more minutes added.")).toBeAttached();
  await expect(page.getByRole("button", { name: "Add 10 more minutes" })).toHaveCount(0);
  // Focus stays at the hold and does not jump to the top of the page.
  expect(await page.evaluate(() => document.activeElement?.textContent)).toContain(
    "10 more minutes added.",
  );
  await expectGoodPage(page);

  await passMinutes(item.id, 10);
  await page.reload();
  await expect(page.getByText("The hold cannot be extended again.").last()).toBeVisible();
  await expect(page.getByRole("button", { name: "Add 10 more minutes" })).toHaveCount(0);

  // Leaves a few seconds, so the page itself reaches the end.
  await db
    .update(listings)
    .set({ reservedUntil: new Date(Date.now() + 4_000) })
    .where(eq(listings.id, item.id));
  await page.reload();
  await expect(heading(page)).toHaveText("Hold ended", { timeout: 15_000 });
  await expect(page.getByText("You have not been charged.")).toBeVisible();
  await expectGoodPage(page);

  // The same buyer has to wait now.
  await page.goto(`/items/${item.id}`);
  await page.getByRole("button", { name: "Buy now" }).click();
  await expect(heading(page)).toHaveText("Not yet");
  await expect(page.getByText(/You can hold this again in \d+ minutes\./)).toBeVisible();
  await expectGoodPage(page);
});

test("a buyer can hold three items, and not a fourth", async ({ page, browser }) => {
  for (const [index, { id }] of (await addItems(browser, 4)).entries()) {
    await page.goto(`/items/${id}`);
    await page.getByRole("button", { name: "Buy now" }).click();
    await expect(heading(page)).toHaveText(index < 3 ? "Checkout" : "Not yet");
  }
  await expect(page.getByText("You are holding 3 items already.")).toBeVisible();
  await expectGoodPage(page);
});

test("a buyer can sign in and come back to the checkout", async ({ page, browser }) => {
  const seller = await createSeller(page);
  await page.context().clearCookies();
  const item = await holdItem(page, browser);
  await page.getByRole("link", { name: "Have an account? Sign in" }).click();
  await expect(page).toHaveURL(`/sign-in?next=${encodeURIComponent(`/checkout/${item.id}`)}`);
  await page.getByLabel("Email").fill(seller.email);
  await page.getByLabel("Password").fill(seller.password);
  await page.locator("main").getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(`/checkout/${item.id}`);
  await expect(page.getByLabel("Email")).toHaveValue(seller.email);
});

test("a paid order shows its private link, and only the buyer sees the result", async ({
  page,
  browser,
}) => {
  const [item] = await addItems(browser);
  if (!item) throw new Error("The item is missing.");
  await db.update(listings).set({ status: "sold" }).where(eq(listings.id, item.id));
  const { resultPath, accessToken } = await addPayment(page.context(), item.id, "paid");

  await page.goto(resultPath);
  await expect(heading(page)).toHaveText("It’s yours");
  await expect(page.getByText("This demo cannot email you")).toBeVisible();
  await expect(page.getByLabel("Private link")).toHaveValue(new RegExp(`/orders/${accessToken}$`));
  await page.getByRole("button", { name: "Copy link" }).click();
  await expect(page.getByText(/^(Link copied|Copy the selected link)\.$/)).toBeVisible();
  await expectGoodPage(page);
  await page.getByRole("link", { name: "View order" }).click();
  await expect(heading(page)).toHaveText("Your order");
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
  await expectGoodPage(page);

  // The link works anywhere. The confirmation page does not.
  const otherContext = await browser.newContext({ viewport: page.viewportSize() });
  const other = await otherContext.newPage();
  await other.goto(`/orders/${accessToken}`);
  await expect(heading(other)).toHaveText("Your order");
  expect((await other.goto(resultPath))?.status()).toBe(404);
  await other.goto(`/orders/${accessToken.slice(1)}`);
  await expect(heading(other)).toHaveText("Order not found");
  await expectGoodPage(other);
  await other.goto(`/items/${item.id}`);
  await expect(heading(other)).toHaveText("Sold");
  await expectGoodPage(other);
  await otherContext.close();
});

test("a late payment explains its refund", async ({ page, browser }) => {
  const [item] = await addItems(browser);
  if (!item) throw new Error("The item is missing.");
  await page.goto((await addPayment(page.context(), item.id, "refunded")).resultPath);
  await expect(heading(page)).toHaveText("Refunded");
  await expectGoodPage(page);
  await page.goto((await addPayment(page.context(), item.id, "refund_due")).resultPath);
  await expect(heading(page)).toHaveText("Refund on its way");
  await expectGoodPage(page);
});
