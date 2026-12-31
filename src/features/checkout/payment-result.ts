import {
  findCheckoutBySession,
  findOrderOfCheckout,
  type BuyerCheckout,
} from "./checkout-queries";
import { refundCheckout } from "./refund-checkout";
import { settleSession } from "./settle-checkouts";
import { describeStripeError, readSession } from "./stripe-payments";

export type PaymentResult =
  | { result: "not-found" }
  /** Stripe has no payment for it, so the buyer goes back to the checkout. */
  | { result: "unpaid"; listingId: string }
  | { result: "ordered"; checkout: BuyerCheckout; accessToken: string; buyerEmail: string }
  | { result: "refunded" | "refund-due" | "confirming"; checkout: BuyerCheckout };

/**
 * Finds out how a payment ended, for the browser that made it. It asks Stripe itself, so the
 * buyer sees their order at once, even if Stripe's notice is late or never comes.
 */
export async function findPaymentResult(
  visitorKey: string | null,
  sessionId: string | string[] | undefined,
): Promise<PaymentResult> {
  if (!visitorKey || typeof sessionId !== "string") return { result: "not-found" };
  const checkout = await findCheckoutBySession(visitorKey, sessionId);
  if (!checkout) return { result: "not-found" };

  const status = await settle(checkout, sessionId);
  if (status === "unpaid") return { result: "unpaid", listingId: checkout.item.id };
  if (status !== "ordered") return { result: status, checkout };

  const order = await findOrderOfCheckout(visitorKey, checkout.id);
  return order ? { result: "ordered", checkout, ...order } : { result: "confirming", checkout };
}

async function settle(
  { id, status }: BuyerCheckout,
  sessionId: string,
): Promise<"ordered" | "refunded" | "refund-due" | "confirming" | "unpaid"> {
  if (status === "paid") return "ordered";
  if (status === "refunded") return "refunded";
  if (status === "closed") return "unpaid";
  if (status === "refund_due") {
    return (await refundCheckout(id)) === "refunded" ? "refunded" : "refund-due";
  }
  try {
    const { outcome } = await settleSession(await readSession(sessionId));
    return outcome === "unknown" ? "confirming" : outcome;
  } catch (error) {
    console.error(`Checkout ${id} could not be confirmed: ${describeStripeError(error)}.`);
    return "confirming";
  }
}
