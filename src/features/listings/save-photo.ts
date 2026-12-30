import { and, eq } from "drizzle-orm";
import { photos } from "@/db/schema";
import { deletePhotos, storePhoto } from "@/lib/photo-storage/photo-storage";
import { findOwnListing } from "./listing-queries";
import { changeOwnListing } from "./own-listing";
import type { PhotoSlot } from "./photo-slots";

/**
 * Puts a photo in one place on the owner's listing, replacing any photo there,
 * and returns its address. A replaced photo keeps its description. Returns null
 * if the listing is not theirs to change.
 */
export async function savePhoto(
  ownerId: string,
  listingId: string,
  slot: PhotoSlot,
  photo: Buffer,
): Promise<string | null> {
  // Checked before storing, so strangers cannot fill the storage. Checked again when saving.
  if (!(await findOwnListing(ownerId, listingId))) return null;

  const imageUrl = await storePhoto(photo);
  try {
    const result = await changeOwnListing(ownerId, listingId, async (tx) => {
      const { position, type } = slot;
      const replaced = await tx.query.photos.findFirst({
        where: and(eq(photos.listingId, listingId), eq(photos.position, position)),
      });
      await tx
        .insert(photos)
        .values({ listingId, position, type, imageUrl })
        .onConflictDoUpdate({ target: [photos.listingId, photos.position], set: { imageUrl } });
      return { replacedUrl: replaced?.imageUrl };
    });
    if (result?.replacedUrl) await deletePhotos([result.replacedUrl]);
    if (!result) await deletePhotos([imageUrl]);
    return result && imageUrl;
  } catch (error) {
    await deletePhotos([imageUrl]);
    throw error;
  }
}

/**
 * Takes a photo off the owner's listing. Refuses to take a required photo off a
 * published item, because buyers must always see it. It can be replaced instead.
 */
export async function removePhoto(
  ownerId: string,
  listingId: string,
  slot: PhotoSlot,
): Promise<"removed" | "required" | null> {
  const result = await changeOwnListing(ownerId, listingId, async (tx, listing) => {
    if (slot.required && listing.status === "published") return "required";
    return tx
      .delete(photos)
      .where(and(eq(photos.listingId, listingId), eq(photos.position, slot.position)))
      .returning({ imageUrl: photos.imageUrl });
  });
  if (result === null || result === "required") return result;

  await deletePhotos(result.map(({ imageUrl }) => imageUrl));
  return "removed";
}
