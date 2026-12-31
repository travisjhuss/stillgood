import { expect, type Browser, type Page } from "@playwright/test";
import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { checkouts, listings, orders } from "@/db/schema";
import { readSession } from "@/features/checkout/stripe-payments";
import { passMinutes } from "@/features/checkout/testing/buyers";
import { addItems } from "./checkout-states";
import { expectNoAxeViolations, expectNoSidewaysScroll } from "./page-checks";
import { test } from "./test-with-own-address";

// Pays in the real Stripe sandbox, to catch anything the stand-in for Stripe gets wrong.
// Runs only with `pnpm test:stripe`. The cards are Stripe's published test cards.
test.slow();

const WORKING_CARD = "4242424242424242";
const DECLINED_CARD = "4000000000000002";
const SCROLL_SETTLE_MS = 300;
const MAX_SHIFT_PX = 10;
const STRIPE_TIMEOUT = { timeout: 30_000 };

const heading = (page: Page) => page.getByRole("heading", { level: 1 });
const payButton = (page: Page) => page.getByRole("button", { name: "Pay $96.00" });
/** Stripe's frame with the card fields. */
const cardFrame = (page: Page) =>
  page.frameLocator('iframe[title="Secure payment input frame"]').first();

/**
 * Presses Pay. On a phone the button is below Stripe's frame, and a click in the same instant as
 * the scroll to it still lands in the frame. People cannot tap that fast, so scroll first.
 */
async function pay(page: Page) {
  await payButton(page).scrollIntoViewIfNeeded();
  await page.waitForTimeout(SCROLL_SETTLE_MS);
  await payButton(page).click();
}

async function startCheckout(page: Page, browser: Browser) {
  const [item] = await addItems(browser);
  if (!item) throw new Error("The item is missing.");
  await page.goto(`/items/${item.id}`);
  await page.getByRole("button", { name: "Buy now" }).click();
  await expect(cardFrame(page).getByLabel("Card number")).toBeVisible(STRIPE_TIMEOUT);

  await page.getByLabel("Email").fill("buyer@example.com");
  await page.getByLabel("Full name").fill("Test Buyer");
  await page.getByLabel("Street address").fill("200 Sample Avenue");
  await page.getByLabel("City").fill("Austin");
  await page.getByLabel("State").selectOption("TX");
  await page.getByLabel("ZIP code").first().fill("78701");
  return item;
}

async function fillCard(page: Page, number: string) {
  const frame = cardFrame(page);
  await frame.getByLabel("Card number").fill(number);
  await frame.getByLabel(/^Expiration/).fill("12 / 34");
  await frame.getByLabel("Security code").fill("123");
  await frame.getByLabel("Country").selectOption("US");
  await frame.getByLabel("ZIP code").fill("78701");
}

const readCheckouts = (listingId: string) =>
  db.select().from(checkouts).where(eq(checkouts.listingId, listingId));

test("a declined card can be followed by one that works", async ({ page, browser }) => {
  const item = await startCheckout(page, browser);
  // Stripe's fields grow once they are on screen, and that must not move the button.
  const buttonTop = () =>
    payButton(page).evaluate((button) => button.getBoundingClientRect().top + window.scrollY);
  const topBefore = await buttonTop();
  await payButton(page).scrollIntoViewIfNeeded();
  await expect(cardFrame(page).getByLabel("ZIP code")).toBeVisible();
  await page.waitForTimeout(SCROLL_SETTLE_MS);
  expect(Math.abs((await buttonTop()) - topBefore)).toBeLessThan(MAX_SHIFT_PX);

  await pay(page);
  await expect(page.getByText("Check your card details.")).toBeVisible();

  await fillCard(page, DECLINED_CARD);
  await pay(page);
  await expect(page.getByText("Your card was declined.").first()).toBeVisible(STRIPE_TIMEOUT);
  await expectNoAxeViolations(page);
  await expectNoSidewaysScroll(page);

  await fillCard(page, WORKING_CARD);
  await pay(page);
  await expect(heading(page)).toHaveText("It’s yours", STRIPE_TIMEOUT);
  const made = await db.select().from(orders).where(eq(orders.listingId, item.id));
  expect(made).toMatchObject([{ itemPriceCents: 8500, shippingCents: 1100, status: "paid" }]);
});

test("Stripe closes the session when the hold ends", async ({ page, browser }) => {
  const item = await startCheckout(page, browser);
  await passMinutes(item.id, 10);
  await page.reload();
  await expect(heading(page)).toHaveText("Hold ended");
  await expect(page.getByText("You have not been charged.")).toBeVisible();
  const [checkout] = await readCheckouts(item.id);
  expect((await readSession(checkout?.stripeSessionId ?? "")).status).toBe("expired");
});

test("a payment that loses the item is refunded", async ({ page, browser }) => {
  const item = await startCheckout(page, browser);
  await fillCard(page, WORKING_CARD);
  // Someone else takes the item after the server's last check, just before Stripe is paid.
  await page.route(/api\.stripe\.com\/v1\/payment_pages\/[^/]+\/confirm/, async (route) => {
    await db.update(listings).set({ reservedBy: "another buyer" }).where(eq(listings.id, item.id));
    await route.continue();
  });
  await pay(page);
  await expect(heading(page)).toHaveText("Refunded", STRIPE_TIMEOUT);
  expect(await readCheckouts(item.id)).toMatchObject([
    { status: "refunded", refundId: expect.stringMatching(/^re_|^pyr_/) },
  ]);
  expect(await db.select().from(orders).where(eq(orders.listingId, item.id))).toEqual([]);
});
