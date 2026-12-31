import { randomBytes, randomUUID } from "node:crypto";
import type { Browser, BrowserContext } from "@playwright/test";
import { db } from "@/db/client";
import { checkouts, orders } from "@/db/schema";
import { addTestItem, addTestStore } from "@/features/listings/testing/published-items";
import { savePhotoFile } from "./store-with-items";
import { uniqueWord } from "./seller-listing";

const ITEM_PRICE_CENTS = 8500;
const SHIPPING_CENTS = 1100;
const BUYER_COOKIE = "stillgood_buyer";

const randomKey = () => randomBytes(32).toString("base64url");

/** Adds published items at $85 with $11 shipping, all in one new store. */
export async function addItems(browser: Browser, amount = 1) {
  const photoUrl = await savePhotoFile(browser);
  const store = await addTestStore(`Moonrise Mercantile ${uniqueWord()}`);
  const items = [];
  for (let index = 0; index < amount; index++) {
    const details = { name: "Suede fringe jacket", priceCents: ITEM_PRICE_CENTS, packageWeightOz: 32 };
    items.push(await addTestItem(store.id, details, {}, photoUrl));
  }
  return items;
}

/**
 * Adds a payment that has already ended, as Stripe's notice would leave it, and gives this
 * browser the key of the buyer who made it. Tests need no Stripe keys this way.
 */
export async function addPayment(
  context: BrowserContext,
  listingId: string,
  status: "paid" | "refunded" | "refund_due",
) {
  const visitorKey = randomKey();
  const paymentId = `pi_${randomUUID()}`;
  const sessionId = `cs_${randomUUID()}`;
  const accessToken = randomKey();
  const prices = { itemPriceCents: ITEM_PRICE_CENTS, shippingCents: SHIPPING_CENTS };

  await db.insert(checkouts).values({
    ...prices,
    listingId,
    visitorKey,
    status,
    paymentId,
    stripeSessionId: sessionId,
    refundId: status === "refunded" ? `re_${randomUUID()}` : null,
  });
  if (status === "paid") {
    await db.insert(orders).values({
      ...prices,
      listingId,
      paymentId,
      accessToken,
      feeCents: 0,
      buyerEmail: "someone@example.org",
      shipToName: "Test Buyer",
      shipToStreet: "200 Sample Avenue",
      shipToCity: "Austin",
      shipToState: "TX",
      shipToZip: "78701",
    });
  }
  await context.addCookies([
    { name: BUYER_COOKIE, value: visitorKey, domain: "localhost", path: "/" },
  ]);
  return { resultPath: `/checkout/complete?session_id=${sessionId}`, accessToken };
}
