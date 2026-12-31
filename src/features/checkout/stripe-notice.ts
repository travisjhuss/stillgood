import { getStripe, stripeWebhookSecret } from "@/lib/stripe/stripe";
import { reopenFailedRefund } from "./refund-checkout";
import { settleSession } from "./settle-checkouts";
import { toSessionState } from "./stripe-payments";

type Notice = ReturnType<ReturnType<typeof getStripe>["webhooks"]["constructEvent"]>;

/** Returns the notice if Stripe really sent it, or null if it is forged, changed or old. */
export function verifyNotice(body: string, signature: string | null): Notice | null {
  if (!stripeWebhookSecret || !signature) return null;
  try {
    return getStripe().webhooks.constructEvent(body, signature, stripeWebhookSecret);
  } catch {
    return null;
  }
}

/**
 * Acts on a notice from Stripe. Returns false if something is left to do, so that Stripe
 * sends it again. Notices can arrive twice or late, and every step here allows for that.
 */
export async function handleNotice(notice: Notice): Promise<boolean> {
  switch (notice.type) {
    case "checkout.session.completed": {
      const result = await settleSession(toSessionState(notice.data.object));
      return result.outcome !== "refund-due";
    }
    case "refund.failed": {
      const { id, failure_reason } = notice.data.object;
      await reopenFailedRefund(id, failure_reason ?? "unknown");
      return true;
    }
    default:
      return true;
  }
}
