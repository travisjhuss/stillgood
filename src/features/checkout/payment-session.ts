import { and, eq, isNull } from "drizzle-orm";
import { db } from "@/db/client";
import { checkouts } from "@/db/schema";
import { readAppUrl } from "@/lib/app-url";
import { stripePublishableKey } from "@/lib/stripe/stripe";
import { CHECKOUT_COMPLETE_PATH, SESSION_PARAM } from "./checkout-paths";
import type { BuyerCheckout } from "./checkout-queries";
import {
  describeStripeError,
  expireSession,
  openSession,
  readSession,
  type SessionState,
} from "./stripe-payments";

/** Stripe swaps this for the session's id when it sends the buyer back. */
const SESSION_ID_PLACEHOLDER = "{CHECKOUT_SESSION_ID}";

export type PaymentForm =
  | { state: "ready"; publishableKey: string; clientSecret: string }
  /** Already paid. The buyer only has to see the result. */
  | { state: "complete"; sessionId: string }
  /** Stripe cannot be reached. */
  | { state: "unavailable" }
  /** This computer has no Stripe keys. Never the case on Vercel, where the build needs them. */
  | { state: "not-set-up" };

/**
 * Returns what the browser needs to pay for this checkout. The first call opens the session
 * with Stripe, and later ones, such as a reload, find it again.
 */
export async function getPaymentForm(checkout: BuyerCheckout): Promise<PaymentForm> {
  if (!stripePublishableKey) return { state: "not-set-up" };
  try {
    const session = checkout.stripeSessionId
      ? await readSession(checkout.stripeSessionId)
      : await openNewSession(checkout);
    if (session?.status === "complete") return { state: "complete", sessionId: session.sessionId };
    if (session?.status !== "open" || !session.clientSecret) return { state: "unavailable" };
    return {
      state: "ready",
      publishableKey: stripePublishableKey,
      clientSecret: session.clientSecret,
    };
  } catch (error) {
    console.error(`Checkout ${checkout.id} has no payment form: ${describeStripeError(error)}.`);
    return { state: "unavailable" };
  }
}

async function openNewSession(checkout: BuyerCheckout): Promise<SessionState | null> {
  const session = await openSession({
    checkoutId: checkout.id,
    itemName: checkout.item.name,
    itemPriceCents: checkout.itemPriceCents,
    shippingCents: checkout.shippingCents,
    returnUrl: `${readAppUrl()}${CHECKOUT_COMPLETE_PATH}?${SESSION_PARAM}=${SESSION_ID_PLACEHOLDER}`,
  });
  if (await saveSessionId(checkout.id, session.sessionId)) return session;

  // The hold ended in the meantime. A session nobody knows about must not stay payable.
  await expireSession(session.sessionId);
  return null;
}

/** Returns false if the checkout is no longer open. Two tabs save the same id, which is fine. */
async function saveSessionId(checkoutId: string, stripeSessionId: string): Promise<boolean> {
  await db
    .update(checkouts)
    .set({ stripeSessionId })
    .where(
      and(
        eq(checkouts.id, checkoutId),
        eq(checkouts.status, "open"),
        isNull(checkouts.stripeSessionId),
      ),
    );
  const saved = await db.query.checkouts.findFirst({
    columns: { status: true, stripeSessionId: true },
    where: eq(checkouts.id, checkoutId),
  });
  return saved?.status === "open" && saved.stripeSessionId === stripeSessionId;
}
