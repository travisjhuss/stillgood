import { and, asc, eq, notExists, sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { checkouts, listings } from "@/db/schema";
import { sendOrderPlacedEmail } from "@/features/orders/send-order-email";
import { isOnHold } from "@/features/listings/listing-availability";
import { NO_BUYER_DETAILS, finishCheckout, type FinishResult } from "./finish-checkout";
import { deleteEndedWaits } from "./holds";
import { refundCheckout, type RefundResult } from "./refund-checkout";
import { describeStripeError, expireSession, type SessionState } from "./stripe-payments";

/** Keeps the daily job well within the time a request may take. The rest wait a day. */
const DAILY_BATCH = 50;

export type SettledSession = Exclude<FinishResult, { outcome: "refund-due" }> | {
  outcome: "refund-due";
  checkoutId: string;
  refund: RefundResult;
};

/** Finishes a session and does what follows from it: the receipt, or the refund. */
export async function settleSession(session: SessionState): Promise<SettledSession> {
  const result = await finishCheckout(session);
  if (result.outcome === "ordered" && result.isNew) await sendOrderPlacedEmail(session.paymentId);
  if (result.outcome !== "refund-due") return result;

  const refund = await refundCheckout(result.checkoutId);
  return refund === "refunded"
    ? { outcome: "refunded", checkoutId: result.checkoutId }
    : { ...result, outcome: "refund-due", refund };
}

/**
 * Closes one item's checkouts whose hold is over, so a buyer with an old page cannot pay any
 * more. Called when a hold ends and before someone else takes the item.
 */
export function settleEndedCheckouts(listingId: string): Promise<void> {
  return settleWhere(eq(checkouts.listingId, listingId));
}

/** Catches everything nobody came back for. Runs once a day. */
export async function settleAllCheckouts(): Promise<void> {
  await settleWhere(undefined);

  const due = await db
    .select({ id: checkouts.id })
    .from(checkouts)
    .where(eq(checkouts.status, "refund_due"))
    // Longest without a try first, so ones that keep failing do not block the rest.
    .orderBy(sql`${checkouts.refundTriedAt} asc nulls first`)
    .limit(DAILY_BATCH);
  for (const { id } of due) await refundCheckout(id);

  await deleteEndedWaits();
}

async function settleWhere(condition: SQL | undefined): Promise<void> {
  const ended = await db
    .select({ id: checkouts.id, sessionId: checkouts.stripeSessionId })
    .from(checkouts)
    .where(
      and(
        eq(checkouts.status, "open"),
        condition,
        notExists(
          db
            .select({ found: sql`1` })
            .from(listings)
            .where(
              and(
                eq(listings.id, checkouts.listingId),
                isOnHold,
                eq(listings.reservedBy, checkouts.visitorKey),
              ),
            ),
        ),
      ),
    )
    .orderBy(asc(checkouts.createdAt))
    .limit(DAILY_BATCH);

  for (const checkout of ended) {
    try {
      await closeCheckout(checkout);
    } catch (error) {
      // It stays open and is tried again later. If it is paid meanwhile, the refund covers it.
      console.error(`Checkout ${checkout.id} was not closed: ${describeStripeError(error)}.`);
    }
  }
}

/**
 * Closes one checkout with Stripe, then erases the buyer's details. In that order, because
 * only Stripe can say for certain that no payment slipped in.
 */
async function closeCheckout({ id, sessionId }: { id: string; sessionId: string | null }) {
  if (sessionId) {
    const session = await expireSession(sessionId);
    if (session.isPaid) {
      await settleSession(session);
      return;
    }
    // Finished but not paid cannot happen with cards. Leave it for Stripe's notice.
    if (session.status !== "expired") return;
  }
  await db
    .update(checkouts)
    .set({ status: "closed", ...NO_BUYER_DETAILS })
    .where(
      and(
        eq(checkouts.id, id),
        eq(checkouts.status, "open"),
        // A session may have been opened since this checkout was read.
        sql`${checkouts.stripeSessionId} is not distinct from ${sessionId}`,
      ),
    );
}
