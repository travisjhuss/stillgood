import { and, asc, eq, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { listings, stores } from "@/db/schema";
import { FEATURED_MAX } from "./featured-limit";
import { isForSale } from "./listing-availability";
import { isListingId, type Transaction } from "./own-listing";

/** "full" means the store already features as many items as it can. */
export type FeatureResult = "saved" | "full" | "not-found";

/** Adds the owner's published item after their other featured ones. */
export function featureListing(ownerId: string, listingId: string): Promise<FeatureResult> {
  return changeFeatured(ownerId, listingId, async (tx, storeId, featuredIds) => {
    // Already done, such as by a double tap.
    if (featuredIds.includes(listingId)) return "saved";

    const [listing] = await tx
      .select({ id: listings.id })
      .from(listings)
      .where(
        and(
          eq(listings.id, listingId),
          eq(listings.storeId, storeId),
          isForSale,
        ),
      )
      // Held until the end, so it cannot be removed halfway through.
      .for("update");
    if (!listing) return "not-found";
    if (featuredIds.length >= FEATURED_MAX) return "full";

    await savePositions(tx, storeId, [...featuredIds, listingId]);
    return "saved";
  });
}

/** Takes the owner's item off their featured items. It stays for sale. */
export function unfeatureListing(ownerId: string, listingId: string): Promise<FeatureResult> {
  return changeFeatured(ownerId, listingId, async (tx, storeId, featuredIds) => {
    // Already off is fine too, such as from a second tab.
    if (featuredIds.includes(listingId)) {
      await savePositions(tx, storeId, featuredIds.filter((id) => id !== listingId));
    }
    return "saved";
  });
}

/**
 * Runs a change on the featured items of this person's own store. The store is
 * locked until it is done, so requests at the same moment take turns and cannot
 * go over the limit.
 */
async function changeFeatured(
  ownerId: string,
  listingId: string,
  change: (tx: Transaction, storeId: string, featuredIds: string[]) => Promise<FeatureResult>,
): Promise<FeatureResult> {
  if (!isListingId(listingId)) return "not-found";

  return db.transaction(async (tx) => {
    const [store] = await tx
      .select({ id: stores.id })
      .from(stores)
      .where(eq(stores.ownerId, ownerId))
      .for("update");
    if (!store) return "not-found";

    const featured = await tx
      .select({ id: listings.id })
      .from(listings)
      .where(and(eq(listings.storeId, store.id), isNotNull(listings.featuredPosition)))
      .orderBy(asc(listings.featuredPosition))
      .for("update");
    return change(tx, store.id, featured.map(({ id }) => id));
  });
}

/** Numbers the featured items from 1 in the order given. This also closes gaps left by sales. */
async function savePositions(tx: Transaction, storeId: string, orderedIds: string[]) {
  // Featuring is not an edit, so the seller's list, sorted by last change, keeps its order.
  const updatedAt = sql`${listings.updatedAt}`;
  // Cleared first, because two items can never share a position, even for a moment.
  await tx
    .update(listings)
    .set({ featuredPosition: null, updatedAt })
    .where(and(eq(listings.storeId, storeId), isNotNull(listings.featuredPosition)));
  for (const [index, id] of orderedIds.entries()) {
    await tx
      .update(listings)
      .set({ featuredPosition: index + 1, updatedAt })
      .where(eq(listings.id, id));
  }
}
