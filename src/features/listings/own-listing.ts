import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { listings, stores } from "@/db/schema";
import { NO_HOLD, currentStatus } from "./listing-availability";

const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type LockedListing = typeof listings.$inferSelect;

/** Says whether text could be a listing's id. Postgres stops with an error on anything else. */
export function isListingId(id: string): boolean {
  return UUID_PATTERN.test(id);
}

/**
 * Runs a change on a listing, only if this person's store owns it. Every change
 * to a listing goes through here, so the permission check cannot be forgotten.
 * The listing is locked until the change is done, so two requests at the same
 * moment, such as publishing and deleting a photo, take turns.
 *
 * Returns null, without running the change, if the listing is missing, belongs
 * to someone else or can no longer be edited. A hold that has ended is taken off
 * first, so the seller can edit the item again.
 */
export async function changeOwnListing<Result>(
  ownerId: string,
  listingId: string,
  change: (tx: Transaction, listing: LockedListing) => Promise<Result>,
): Promise<Result | null> {
  if (!isListingId(listingId)) return null;

  return db.transaction(async (tx) => {
    const [row] = await tx
      .select({ listing: listings, status: currentStatus })
      .from(listings)
      .innerJoin(stores, eq(stores.id, listings.storeId))
      .where(and(eq(listings.id, listingId), eq(stores.ownerId, ownerId)))
      .for("update", { of: listings });
    if (!row || !isEditable(row.status)) return null;
    if (row.status === row.listing.status) return change(tx, row.listing);

    const released = { status: row.status, ...NO_HOLD };
    // The hold ending is not an edit, so the seller's list keeps its order.
    await tx
      .update(listings)
      .set({ ...released, updatedAt: row.listing.updatedAt })
      .where(eq(listings.id, listingId));
    return change(tx, { ...row.listing, ...released });
  });
}

/** Sellers can change drafts and published items, but not ones that are sold, held or removed. */
export function isEditable(status: LockedListing["status"]): status is "draft" | "published" {
  return status === "draft" || status === "published";
}
