import { and, eq, isNull, lt, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { checkouts } from "@/db/schema";
import { describeStripeError, refundPayment } from "./stripe-payments";

/** Longer than a request to Stripe can take, so a try that is still running is left alone. */
const RETRY_AFTER_SECONDS = 2 * 60;

/** "waiting" means another try is running or has just failed, so it is too early for the next. */
export type RefundResult = "refunded" | "failed" | "waiting";

/**
 * Sends the money back for a checkout that was paid too late. Safe to call again at any time.
 *
 * Three things prevent a double refund: only one try can run at once, each try first looks for
 * a refund that already worked, and Stripe never refunds more than was paid. A failure is
 * saved, and the money stays marked as due until a later try works.
 */
export async function refundCheckout(checkoutId: string): Promise<RefundResult> {
  // One update both checks that no try is running and starts this one.
  const [claimed] = await db
    .update(checkouts)
    .set({ refundAttempts: sql`${checkouts.refundAttempts} + 1`, refundTriedAt: sql`now()` })
    .where(
      and(
        eq(checkouts.id, checkoutId),
        eq(checkouts.status, "refund_due"),
        or(
          isNull(checkouts.refundTriedAt),
          lt(
            checkouts.refundTriedAt,
            sql`now() - make_interval(secs => ${RETRY_AFTER_SECONDS})`,
          ),
        ),
      ),
    )
    .returning({ paymentId: checkouts.paymentId, attempts: checkouts.refundAttempts });
  if (!claimed?.paymentId) {
    const checkout = await db.query.checkouts.findFirst({ where: eq(checkouts.id, checkoutId) });
    return checkout?.status === "refunded" ? "refunded" : "waiting";
  }

  try {
    const refundId = await refundPayment(
      claimed.paymentId,
      `refund-${checkoutId}-${claimed.attempts}`,
    );
    await db
      .update(checkouts)
      .set({ status: "refunded", refundId, refundError: null, email: null })
      .where(eq(checkouts.id, checkoutId));
    return "refunded";
  } catch (error) {
    const refundError = describeStripeError(error);
    console.error(`Refund for checkout ${checkoutId} failed: ${refundError}.`);
    await db.update(checkouts).set({ refundError }).where(eq(checkouts.id, checkoutId));
    return "failed";
  }
}

/**
 * Marks a refund as still due after the bank sent it back, which can happen days after it was
 * made. Stripe then holds the money again. The daily job tries once more.
 */
export async function reopenFailedRefund(refundId: string, reason: string): Promise<void> {
  const [reopened] = await db
    .update(checkouts)
    .set({ status: "refund_due", refundId: null, refundError: reason })
    // Only the refund we are counting on. A repeated notice about an older one changes nothing.
    .where(and(eq(checkouts.refundId, refundId), eq(checkouts.status, "refunded")))
    .returning({ id: checkouts.id });
  if (reopened) console.error(`Refund for checkout ${reopened.id} came back: ${reason}.`);
}
