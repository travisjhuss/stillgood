import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { checkouts, listings } from "@/db/schema";
import { isListingId } from "@/features/listings/own-listing";
import type { BuyerDetails } from "./buyer-details";
import {
  addEmailToWait,
  isHeldBy,
  ownsListing,
  releaseHold,
  shareEmailWait,
  type Buyer,
} from "./holds";

/** "not-held" means the hold ended or was never theirs. */
export type SaveDetailsResult = "saved" | "not-held" | "wait" | "own-item";

/**
 * Saves who the buyer is and where to ship, just before they pay. This is the server's last
 * check: only the buyer holding the item gets past it. A payment made without it is sent back.
 */
export function saveBuyerDetails(
  { visitorKey, account }: Buyer,
  listingId: string,
  details: BuyerDetails,
): Promise<SaveDetailsResult> {
  if (!isListingId(listingId)) return Promise.resolve("not-held");

  return db.transaction(async (tx) => {
    // Locked, so the hold cannot be taken over while the details are saved.
    const [held] = await tx
      .select({ id: listings.id })
      .from(listings)
      .where(and(eq(listings.id, listingId), isHeldBy(visitorKey)))
      .for("update");
    if (!held) return "not-held";

    // Checked again, because someone may have signed in after pressing Buy.
    const isOwn = account !== null && (await ownsListing(tx, account.id, listingId));
    if (isOwn || (await shareEmailWait(tx, listingId, visitorKey, details.email))) {
      await releaseHold(tx, visitorKey, listingId);
      return isOwn ? "own-item" : "wait";
    }

    const [current] = await tx
      .select({ id: checkouts.id })
      .from(checkouts)
      .where(
        and(
          eq(checkouts.listingId, listingId),
          eq(checkouts.visitorKey, visitorKey),
          eq(checkouts.status, "open"),
        ),
      )
      .orderBy(desc(checkouts.createdAt))
      .limit(1);
    if (!current) return "not-held";

    await tx
      .update(checkouts)
      .set({
        buyerId: account?.id ?? null,
        email: details.email,
        shipToName: details.fullName,
        shipToStreet: details.street,
        shipToUnit: details.unit || null,
        shipToCity: details.city,
        shipToState: details.state,
        shipToZip: details.zip,
      })
      .where(eq(checkouts.id, current.id));
    await addEmailToWait(tx, listingId, visitorKey, details.email);
    return "saved";
  });
}
