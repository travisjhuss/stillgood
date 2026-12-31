"use server";

import { redirect } from "next/navigation";
import { listFieldErrors, type FieldError } from "@/components/ui/field-errors";
import { buyerDetailsSchema, type BuyerFormValues } from "./buyer-details";
import { checkoutPath, holdRefusedPath } from "./checkout-paths";
import { readBuyer, startAsBuyer } from "./current-buyer";
import { extendHold, startHold } from "./holds";
import { saveBuyerDetails } from "./save-buyer-details";
import { settleEndedCheckouts } from "./settle-checkouts";

/** Holds the item for this visitor and opens its checkout, or explains why it cannot. */
export async function buyNowAction(listingId: string): Promise<void> {
  const buyer = await startAsBuyer();
  // Before the item changes hands: a buyer whose hold ran out can no longer pay, and one
  // who paid just in time gets it.
  await settleEndedCheckouts(listingId);
  const result = await startHold(buyer, listingId);
  redirect(
    result.outcome === "held" ? checkoutPath(listingId) : holdRefusedPath(listingId, result.reason),
  );
}

export type ExtendResult = { secondsLeft: number } | { error: string };

/** Adds 10 minutes to this visitor's own hold, once. */
export async function extendHoldAction(listingId: string): Promise<ExtendResult> {
  const buyer = await readBuyer();
  const secondsLeft = buyer && (await extendHold(buyer.visitorKey, listingId));
  return secondsLeft
    ? { secondsLeft }
    : { error: "The hold could not be extended. It may have ended already." };
}

export type PreparePaymentResult =
  | { outcome: "ready" }
  | { outcome: "invalid"; errors: FieldError[] }
  /** The page has to be loaded again, because this visitor can no longer pay. */
  | { outcome: "refused"; path: string };

/**
 * Checks and saves the buyer's details right before the browser asks Stripe to take the
 * payment. It takes no price, because the amount was fixed on the server with the hold.
 */
export async function preparePaymentAction(
  listingId: string,
  values: BuyerFormValues,
): Promise<PreparePaymentResult> {
  const buyer = await readBuyer();
  if (!buyer) return { outcome: "refused", path: checkoutPath(listingId) };

  const details = buyerDetailsSchema.safeParse(values);
  if (!details.success) return { outcome: "invalid", errors: listFieldErrors(details.error) };

  const result = await saveBuyerDetails(buyer, listingId, details.data);
  if (result === "saved") return { outcome: "ready" };
  await settleEndedCheckouts(listingId);
  return {
    outcome: "refused",
    path: result === "not-held" ? checkoutPath(listingId) : holdRefusedPath(listingId, result),
  };
}
