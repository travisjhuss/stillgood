import { and, asc, desc, eq, inArray, ne } from "drizzle-orm";
import { db } from "@/db/client";
import { listings, photos, stores } from "@/db/schema";
import { currentStatus } from "./listing-availability";
import { isEditable, isListingId } from "./own-listing";
import { FRONT_POSITION } from "./photo-slots";

// For a listing's owner only. What everyone may see is in shop-queries.ts.

/**
 * Returns the owner's draft or published listing with everything in it, or undefined.
 * An item on hold or sold cannot be edited, so it is not returned.
 */
export async function findOwnListing(ownerId: string, listingId: string) {
  if (!isListingId(listingId)) return undefined;
  const listing = await db.query.listings.findFirst({
    columns: { search: false, reservedBy: false },
    extras: { currentStatus: currentStatus.as("current_status") },
    where: and(
      eq(listings.id, listingId),
      inArray(
        listings.storeId,
        db.select({ id: stores.id }).from(stores).where(eq(stores.ownerId, ownerId)),
      ),
    ),
    with: {
      photos: { orderBy: asc(photos.position) },
      measurements: true,
      store: { columns: { name: true, slug: true } },
    },
  });
  return listing && isEditable(listing.currentStatus)
    ? { ...listing, status: listing.currentStatus }
    : undefined;
}

/** Lists everything the owner has not removed, for their store page, last changed first. */
export function listOwnListings(ownerId: string) {
  return db
    .select({
      id: listings.id,
      status: currentStatus,
      name: listings.name,
      priceCents: listings.priceCents,
      featuredPosition: listings.featuredPosition,
      photoUrl: photos.imageUrl,
    })
    .from(listings)
    .innerJoin(stores, eq(stores.id, listings.storeId))
    .leftJoin(
      photos,
      and(eq(photos.listingId, listings.id), eq(photos.position, FRONT_POSITION)),
    )
    .where(and(eq(stores.ownerId, ownerId), ne(listings.status, "removed")))
    .orderBy(desc(listings.updatedAt));
}

export type OwnListing = Awaited<ReturnType<typeof listOwnListings>>[number];
