import { randomBytes } from "node:crypto";
import { and, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { checkouts, holdCooldowns, listings } from "@/db/schema";
import type { BuyerDetails } from "../buyer-details";
import { findLatestCheckout } from "../checkout-queries";
import { startHold, type Buyer } from "../holds";
import { getPaymentForm } from "../payment-session";
import { saveBuyerDetails } from "../save-buyer-details";

/** Makes a guest in their own browser. */
export const createGuest = (): Buyer => ({
  visitorKey: randomBytes(32).toString("base64url"),
  account: null,
});

export const createDetails = (email = "buyer@example.com"): BuyerDetails => ({
  email,
  fullName: "Test Buyer",
  street: "200 Sample Avenue",
  unit: "",
  city: "Austin",
  state: "TX",
  zip: "78701",
});

/** Goes through the checkout up to the moment of paying, and returns the Stripe session's id. */
export async function reachPayment(buyer: Buyer, listingId: string, email?: string) {
  const hold = await startHold(buyer, listingId);
  if (hold.outcome !== "held") throw new Error(`Not held: ${hold.reason}`);
  const sessionId = await openPaymentForm(buyer, listingId);
  const saved = await saveBuyerDetails(buyer, listingId, createDetails(email));
  if (saved !== "saved") throw new Error(`Not saved: ${saved}`);
  return sessionId;
}

/** Opens the payment form of a held item and returns the Stripe session's id. */
export async function openPaymentForm({ visitorKey }: Buyer, listingId: string) {
  const checkout = await findLatestCheckout(visitorKey, listingId);
  if (!checkout) throw new Error("There is no checkout.");
  await getPaymentForm(checkout);
  const opened = await findLatestCheckout(visitorKey, listingId);
  if (!opened?.stripeSessionId) throw new Error("There is no session.");
  return opened.stripeSessionId;
}

/** Moves a hold and its wait into the past, as if this many minutes went by. */
export async function passMinutes(listingId: string, minutes: number) {
  const interval = sql`make_interval(mins => ${minutes})`;
  await db
    .update(listings)
    .set({ reservedUntil: sql`${listings.reservedUntil} - ${interval}` })
    .where(and(eq(listings.id, listingId), eq(listings.status, "reserved")));
  await db
    .update(holdCooldowns)
    .set({ waitUntil: sql`${holdCooldowns.waitUntil} - ${interval}` })
    .where(eq(holdCooldowns.listingId, listingId));
}

export async function readListing(listingId: string) {
  const listing = await db.query.listings.findFirst({ where: eq(listings.id, listingId) });
  if (!listing) throw new Error("There is no listing.");
  return listing;
}

export async function readCheckout(sessionId: string) {
  const checkout = await db.query.checkouts.findFirst({
    where: eq(checkouts.stripeSessionId, sessionId),
  });
  if (!checkout) throw new Error("There is no checkout.");
  return checkout;
}
