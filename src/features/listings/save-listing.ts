import { and, eq, notExists, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { listings, measurements, photos } from "@/db/schema";
import type { FieldError } from "@/components/ui/field-errors";
import { findOwnStore } from "@/features/stores/store-queries";
import { deletePhotos } from "@/lib/photo-storage/photo-storage";
import { toListingDetails } from "./listing-details";
import { findMissingDetails, type ListingDetails } from "./listing-rules";
import { changeOwnListing, type Transaction } from "./own-listing";

export type SaveListingResult =
  | { outcome: "saved" }
  | { outcome: "incomplete"; errors: FieldError[] };

/**
 * Starts a draft in the owner's store and returns its id, or null if they have
 * no store. Photos need a listing to belong to, so the draft exists before the
 * form opens. A blank one from last time is used again, so they do not pile up.
 */
export async function startDraft(ownerId: string): Promise<string | null> {
  const store = await findOwnStore(ownerId);
  if (!store) return null;

  const blank = await db.query.listings.findFirst({
    columns: { id: true },
    where: and(
      eq(listings.storeId, store.id),
      eq(listings.status, "draft"),
      eq(listings.updatedAt, listings.createdAt),
      notExists(
        db.select({ found: sql`1` }).from(photos).where(eq(photos.listingId, listings.id)),
      ),
    ),
  });
  if (blank) return blank.id;

  const [draft] = await db
    .insert(listings)
    .values({ storeId: store.id })
    .returning({ id: listings.id });
  return draft?.id ?? null;
}

/**
 * Saves the form to the owner's listing. A draft may have gaps unless
 * mustBeComplete is set. A published listing never may, whatever is asked.
 */
export function saveListing(
  ownerId: string,
  listingId: string,
  details: ListingDetails,
  { mustBeComplete }: { mustBeComplete: boolean },
): Promise<SaveListingResult | null> {
  return changeOwnListing(ownerId, listingId, async (tx, listing) => {
    if (mustBeComplete || listing.status === "published") {
      const errors = findMissingDetails(details, await listPhotoPositions(tx, listingId));
      if (errors.length > 0) return { outcome: "incomplete", errors };
    }

    const { measurements: inches, photoDescriptions, ...columns } = details;
    await tx.update(listings).set(columns).where(eq(listings.id, listingId));

    await tx.delete(measurements).where(eq(measurements.listingId, listingId));
    if (inches.length > 0) {
      await tx.insert(measurements).values(inches.map((row) => ({ ...row, listingId })));
    }
    for (const { position, description } of photoDescriptions) {
      await tx
        .update(photos)
        .set({ description })
        .where(and(eq(photos.listingId, listingId), eq(photos.position, position)));
    }
    return { outcome: "saved" };
  });
}

/**
 * Shows the owner's draft to buyers. Checks what is saved again, because a photo
 * may have changed since the form was checked. The caller checks payouts first.
 */
export function publishListing(
  ownerId: string,
  listingId: string,
): Promise<SaveListingResult | null> {
  return changeOwnListing(ownerId, listingId, async (tx, listing) => {
    // Already done, such as by a double tap. Keeps the first published date.
    if (listing.status === "published") return { outcome: "saved" };

    const savedPhotos = await tx.query.photos.findMany({ where: eq(photos.listingId, listingId) });
    const savedMeasurements = await tx.query.measurements.findMany({
      where: eq(measurements.listingId, listingId),
    });
    const details = toListingDetails({
      ...listing,
      photos: savedPhotos,
      measurements: savedMeasurements,
    });
    const errors = findMissingDetails(details, savedPhotos.map(({ position }) => position));
    if (errors.length > 0) return { outcome: "incomplete", errors };

    await tx
      .update(listings)
      .set({ status: "published", publishedAt: new Date() })
      .where(eq(listings.id, listingId));
    return { outcome: "saved" };
  });
}

/**
 * Takes the owner's listing down. A draft is deleted with its photos. A
 * published one is kept but hidden, so that milestone 8 can restore it.
 */
export async function removeListing(ownerId: string, listingId: string): Promise<boolean> {
  const unusedPhotos = await changeOwnListing(ownerId, listingId, async (tx, listing) => {
    if (listing.status === "published") {
      await tx
        .update(listings)
        .set({ status: "removed", featuredPosition: null })
        .where(eq(listings.id, listingId));
      return [];
    }
    const draftPhotos = await tx.query.photos.findMany({ where: eq(photos.listingId, listingId) });
    await tx.delete(listings).where(eq(listings.id, listingId));
    return draftPhotos.map(({ imageUrl }) => imageUrl);
  });
  if (!unusedPhotos) return false;

  await deletePhotos(unusedPhotos);
  return true;
}

async function listPhotoPositions(tx: Transaction, listingId: string): Promise<number[]> {
  const rows = await tx
    .select({ position: photos.position })
    .from(photos)
    .where(eq(photos.listingId, listingId));
  return rows.map(({ position }) => position);
}
