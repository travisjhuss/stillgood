/** Address of the checkout for one item. */
export const checkoutPath = (listingId: string) => `/checkout/${listingId}`;

/** Address a buyer comes back to after paying. */
export const CHECKOUT_COMPLETE_PATH = "/checkout/complete";
/** Names the Stripe session in that address. */
export const SESSION_PARAM = "session_id";

/** Address of the page for one finished payment. */
export const checkoutCompletePath = (sessionId: string) =>
  `${CHECKOUT_COMPLETE_PATH}?${SESSION_PARAM}=${encodeURIComponent(sessionId)}`;

/** Address the buyer is sent to when an item cannot be held, with the reason. */
export const HOLD_REFUSED_PARAM = "refused";
export const holdRefusedPath = (listingId: string, reason: string) =>
  `${checkoutPath(listingId)}?${HOLD_REFUSED_PARAM}=${reason}`;
