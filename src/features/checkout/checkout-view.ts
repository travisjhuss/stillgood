import type { Item } from "@/features/listings/item";
import { findPublicItem, type Availability } from "@/features/listings/shop-queries";
import { findLatestCheckout, type BuyerCheckout } from "./checkout-queries";
import { findOwnHold, findWaitSeconds, type Buyer, type HoldRefusal } from "./holds";
import { getPaymentForm, type PaymentForm } from "./payment-session";
import { settleEndedCheckouts } from "./settle-checkouts";

/** What the checkout page shows. */
export type CheckoutView =
  | { view: "not-found" }
  | { view: "sold" | "held-by-other" | "too-many-holds" | "own-item" | "hold-failed"; item: Item }
  | { view: "must-wait"; item: Item; waitSeconds: number }
  | { view: "hold-ended"; item: Item; checkout: BuyerCheckout; waitSeconds: number }
  /** Nothing to check out. The item page has the Buy button. */
  | { view: "back-to-item" }
  /** This browser's payment went through, so its result is what they need. */
  | { view: "paid"; sessionId: string }
  | {
      view: "form";
      checkout: BuyerCheckout;
      hold: { secondsLeft: number; isExtended: boolean };
      payment: Exclude<PaymentForm, { state: "complete" }>;
    };

const REFUSALS: readonly string[] = [
  "unavailable",
  "wait",
  "limit",
  "own-item",
] satisfies HoldRefusal[];

/** Reads the reason in the page's address, which anyone can change. */
export function readHoldRefusal(value: string | string[] | undefined): HoldRefusal | null {
  return typeof value === "string" && REFUSALS.includes(value) ? (value as HoldRefusal) : null;
}

/**
 * Decides what this visitor sees at the checkout of an item. The hold's state comes from the
 * database each time. The refusal only picks which explanation to show.
 */
export async function findCheckoutView(
  listingId: string,
  buyer: Buyer | null,
  refusal: HoldRefusal | null,
): Promise<CheckoutView> {
  const visitorKey = buyer?.visitorKey ?? null;
  const found = await findPublicItem(listingId, visitorKey);
  if (!found) return { view: "not-found" };
  const { item, availability } = found;
  if (!buyer) return viewWithoutHold(item, availability, refusal, null);

  const latest = await findLatestCheckout(buyer.visitorKey, listingId);
  const hold = await findOwnHold(buyer.visitorKey, listingId);
  if (latest?.status === "open" && hold) {
    const payment = await getPaymentForm(latest);
    return payment.state === "complete"
      ? { view: "paid", sessionId: payment.sessionId }
      : { view: "form", checkout: latest, hold, payment };
  }

  // The hold just ended. Close its session now, so the page can say for certain whether
  // the buyer was charged.
  if (latest?.status === "open") await settleEndedCheckouts(listingId);
  const checkout =
    latest?.status === "open" ? await findLatestCheckout(buyer.visitorKey, listingId) : latest;
  if (checkout?.stripeSessionId && isPaid(checkout) && !refusal) {
    return { view: "paid", sessionId: checkout.stripeSessionId };
  }

  const waitSeconds = await findWaitSeconds(buyer.visitorKey, buyer.account?.email, listingId);
  if (availability !== "sold" && !refusal && checkout && waitSeconds) {
    return { view: "hold-ended", item, checkout, waitSeconds };
  }
  return viewWithoutHold(item, availability, refusal, waitSeconds);
}

function isPaid({ status }: BuyerCheckout): boolean {
  return status === "paid" || status === "refund_due" || status === "refunded";
}

function viewWithoutHold(
  item: Item,
  availability: Availability,
  refusal: HoldRefusal | null,
  waitSeconds: number | null,
): CheckoutView {
  if (availability === "sold") return { view: "sold", item };
  if (refusal === "own-item") return { view: "own-item", item };
  if (availability === "held") return { view: "held-by-other", item };
  if (refusal === "wait" && waitSeconds) return { view: "must-wait", item, waitSeconds };
  if (refusal === "limit") return { view: "too-many-holds", item };
  if (refusal === "unavailable") return { view: "hold-failed", item };
  return { view: "back-to-item" };
}
