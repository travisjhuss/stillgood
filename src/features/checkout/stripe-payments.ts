import Stripe from "stripe";
import { getStripe } from "@/lib/stripe/stripe";

// Every request to Stripe goes through this file, so tests can put a stand-in in its place.

export const CURRENCY = "usd";

/**
 * Stripe keeps a session open for at least 30 minutes, which is longer than any hold. One
 * minute is added because Stripe compares this with its own clock.
 */
const SESSION_LIFETIME_SECONDS = 31 * 60;
const MS_PER_SECOND = 1000;
/** Far more than one payment can have. */
const REFUNDS_TO_CHECK = 100;

export type SessionRequest = {
  checkoutId: string;
  itemName: string;
  itemPriceCents: number;
  shippingCents: number;
  /** Where the bank sends the buyer back to after an extra check. */
  returnUrl: string;
};

/** What Stripe knows about one checkout. */
export type SessionState = {
  sessionId: string;
  /** Lets the browser pay this one session. Give it only to the buyer holding the item. */
  clientSecret: string | null;
  status: "open" | "expired" | "complete";
  isPaid: boolean;
  paymentId: string | null;
  amountCents: number | null;
  currency: string | null;
};

/** Opens a session that can be paid once, for exactly the amounts given. */
export async function openSession(request: SessionRequest): Promise<SessionState> {
  const { checkoutId, itemName, itemPriceCents, shippingCents, returnUrl } = request;
  const toLine = (name: string, cents: number) => ({
    quantity: 1,
    price_data: { currency: CURRENCY, unit_amount: cents, product_data: { name } },
  });

  const session = await getStripe().checkout.sessions.create(
    {
      ui_mode: "elements",
      mode: "payment",
      // Cards are settled right away. Bank payments can take days, and a hold lasts minutes.
      allowed_payment_method_types: ["card"],
      line_items: [toLine(itemName, itemPriceCents), toLine("Shipping", shippingCents)],
      // Milestone 6 pays the seller from this payment and finds it by this name.
      payment_intent_data: { transfer_group: checkoutId },
      client_reference_id: checkoutId,
      return_url: returnUrl,
      expires_at: Math.floor(Date.now() / MS_PER_SECOND) + SESSION_LIFETIME_SECONDS,
    },
    // Asking twice, such as from two tabs, gives the same session.
    { idempotencyKey: `session-${checkoutId}` },
  );
  return toSessionState(session);
}

/** Asks Stripe where a session is now. Never trust the browser's word for a payment. */
export async function readSession(sessionId: string): Promise<SessionState> {
  return toSessionState(await getStripe().checkout.sessions.retrieve(sessionId));
}

/**
 * Closes a session so it can no longer be paid, and returns where it ended. Stripe refuses
 * if it was already paid or closed, and then the answer says which.
 */
export async function expireSession(sessionId: string): Promise<SessionState> {
  try {
    return toSessionState(await getStripe().checkout.sessions.expire(sessionId));
  } catch (error) {
    if (!(error instanceof Stripe.errors.StripeInvalidRequestError)) throw error;
    const session = await readSession(sessionId);
    if (session.status === "open") throw error;
    return session;
  }
}

/** Turns Stripe's session, from an answer or a notice, into the parts the app uses. */
export function toSessionState(session: Stripe.Checkout.Session): SessionState {
  const { id, client_secret, status, payment_status, payment_intent, amount_total, currency } =
    session;
  return {
    sessionId: id,
    clientSecret: client_secret,
    status: toStatus(status),
    isPaid: payment_status === "paid",
    paymentId: typeof payment_intent === "string" ? payment_intent : (payment_intent?.id ?? null),
    amountCents: amount_total,
    currency,
  };
}

/** Stripe's types allow statuses that do not exist yet. Those count as still open. */
function toStatus(status: string | null): SessionState["status"] {
  return status === "complete" || status === "expired" ? status : "open";
}

/**
 * Sends the whole payment back and returns the refund's id. Safe to repeat: it first looks for
 * a refund that already worked, such as one whose answer was lost, and Stripe itself never
 * refunds more than was paid. The key must be new for each try, because Stripe answers a
 * repeated key with the first result, even when that was a failure.
 */
export async function refundPayment(paymentId: string, tryKey: string): Promise<string> {
  const stripe = getStripe();
  const earlier = await stripe.refunds.list({ payment_intent: paymentId, limit: REFUNDS_TO_CHECK });
  const working = earlier.data.find(isWorkingRefund);
  if (working) return working.id;

  const refund = await stripe.refunds.create(
    { payment_intent: paymentId },
    { idempotencyKey: tryKey },
  );
  if (!isWorkingRefund(refund)) throw new RefundRefusedError(refund.failure_reason ?? "refused");
  return refund.id;
}

/** "pending" counts, because Stripe finishes it by itself. */
function isWorkingRefund({ status }: Stripe.Refund): boolean {
  return status !== "failed" && status !== "canceled";
}

class RefundRefusedError extends Error {
  constructor(readonly code: string) {
    super(`Stripe did not make the refund: ${code}.`);
  }
}

/** Returns a short code for the log. Stripe's full messages can hold details of the buyer. */
export function describeStripeError(error: unknown): string {
  if (error instanceof RefundRefusedError) return error.code;
  if (error instanceof Stripe.errors.StripeError) return error.code ?? error.type;
  return "unknown";
}
