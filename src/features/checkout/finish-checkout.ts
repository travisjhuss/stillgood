import { eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { checkouts, holdCooldowns, listings, orders } from "@/db/schema";
import { NO_HOLD, isForSale } from "@/features/listings/listing-availability";
import type { Transaction } from "@/features/listings/own-listing";
import { createOrderToken } from "@/features/orders/order-token";
import { calculateFeeCents } from "@/features/orders/platform-fee";
import { CURRENCY, type SessionState } from "./stripe-payments";

type Checkout = typeof checkouts.$inferSelect;

/** Clears a buyer's details from a checkout. An order keeps its own copy. */
export const NO_ADDRESS = {
  shipToName: null,
  shipToStreet: null,
  shipToUnit: null,
  shipToCity: null,
  shipToState: null,
  shipToZip: null,
} as const;
export const NO_BUYER_DETAILS = { email: null, ...NO_ADDRESS } as const;

export type FinishResult =
  /** No checkout has this session, such as one made by another copy of the app. */
  | { outcome: "unknown" }
  | { outcome: "unpaid" }
  /** isNew is true for exactly one call, the one that made the order. */
  | { outcome: "ordered"; checkoutId: string; isNew: boolean }
  | { outcome: "refund-due" | "refunded"; checkoutId: string };

/**
 * Turns a paid session into an order, or marks its money to be sent back. Pass what Stripe
 * says about the session, never what the browser says.
 *
 * Stripe can send the same notice twice, and the confirmation page calls this too. That is
 * safe at any time and at the same moment: the listing and checkout are locked, so calls take
 * turns, and every call after the first only reports what was decided.
 */
export function finishCheckout(session: SessionState): Promise<FinishResult> {
  return db.transaction(async (tx) => {
    const [found] = await tx
      .select({ id: checkouts.id, listingId: checkouts.listingId })
      .from(checkouts)
      .where(eq(checkouts.stripeSessionId, session.sessionId));
    if (!found) return { outcome: "unknown" };

    // The listing first, in the same order as everywhere else, so no two requests wait for
    // each other forever.
    const [listing] = await tx
      .select({ isForSale: sql<boolean>`${isForSale}`, reservedBy: listings.reservedBy })
      .from(listings)
      .where(eq(listings.id, found.listingId))
      .for("update");
    const [checkout] = await tx
      .select()
      .from(checkouts)
      .where(eq(checkouts.id, found.id))
      .for("update");
    if (!listing || !checkout) return { outcome: "unknown" };

    const checkoutId = checkout.id;
    if (checkout.status === "paid") return { outcome: "ordered", checkoutId, isNew: false };
    if (checkout.status === "refund_due") return { outcome: "refund-due", checkoutId };
    if (checkout.status === "refunded") return { outcome: "refunded", checkoutId };
    if (!session.isPaid || !session.paymentId) return { outcome: "unpaid" };

    const isFree = listing.isForSale || listing.reservedBy === checkout.visitorKey;
    const hasOrder =
      isFree &&
      isRightAmount(checkout, session) &&
      (await addOrder(tx, checkout, session.paymentId));

    await tx
      .update(checkouts)
      .set({
        paymentId: session.paymentId,
        status: hasOrder ? "paid" : "refund_due",
        ...NO_ADDRESS,
        // Kept until the refund is made, in case the buyer has to be told about it.
        email: hasOrder ? null : checkout.email,
      })
      .where(eq(checkouts.id, checkoutId));
    return hasOrder
      ? { outcome: "ordered", checkoutId, isNew: true }
      : { outcome: "refund-due", checkoutId };
  });
}

/** Compares what Stripe took with the price saved when the hold began. */
function isRightAmount({ itemPriceCents, shippingCents }: Checkout, session: SessionState) {
  return session.currency === CURRENCY && session.amountCents === itemPriceCents + shippingCents;
}

/**
 * Makes the order and marks the item sold. Returns false if the buyer's details are missing,
 * which only happens when a payment skipped the server's last check.
 */
async function addOrder(tx: Transaction, checkout: Checkout, paymentId: string): Promise<boolean> {
  const { listingId, email, shipToName, shipToStreet, shipToCity, shipToState, shipToZip } =
    checkout;
  if (!email || !shipToName || !shipToStreet || !shipToCity || !shipToState || !shipToZip) {
    return false;
  }

  await tx.insert(orders).values({
    listingId,
    buyerId: checkout.buyerId,
    buyerEmail: email,
    itemPriceCents: checkout.itemPriceCents,
    shippingCents: checkout.shippingCents,
    feeCents: calculateFeeCents(checkout.itemPriceCents),
    shipToName,
    shipToStreet,
    shipToUnit: checkout.shipToUnit,
    shipToCity,
    shipToState,
    shipToZip,
    paymentId,
    accessToken: createOrderToken(),
  });
  await tx
    .update(listings)
    // The database refuses to sell an item that is still featured.
    .set({ status: "sold", featuredPosition: null, ...NO_HOLD })
    .where(eq(listings.id, listingId));
  // Nobody can hold it now, so nobody has to wait, and the emails in the waits can go.
  await tx.delete(holdCooldowns).where(eq(holdCooldowns.listingId, listingId));
  return true;
}
