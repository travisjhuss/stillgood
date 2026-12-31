import { and, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { listings, orders, photos, stores } from "@/db/schema";
import { FRONT_POSITION } from "@/features/listings/photo-slots";
import { isOrderToken } from "./order-token";

/**
 * Returns the order a private link opens, or null. It leaves out the email and address, so a
 * link that is passed on does not show where the buyer lives.
 */
export async function findOrderByToken(accessToken: string) {
  if (!isOrderToken(accessToken)) return null;
  const [order] = await db
    .select({
      status: orders.status,
      itemPriceCents: orders.itemPriceCents,
      shippingCents: orders.shippingCents,
      createdAt: orders.createdAt,
      item: {
        id: listings.id,
        name: listings.name,
        era: listings.era,
        size: listings.size,
        photoUrl: photos.imageUrl,
        storeName: stores.name,
        storeSlug: stores.slug,
      },
    })
    .from(orders)
    .innerJoin(listings, eq(listings.id, orders.listingId))
    .innerJoin(stores, eq(stores.id, listings.storeId))
    .leftJoin(photos, and(eq(photos.listingId, listings.id), eq(photos.position, FRONT_POSITION)))
    .where(eq(orders.accessToken, accessToken));
  return order ?? null;
}

export type PrivateOrder = NonNullable<Awaited<ReturnType<typeof findOrderByToken>>>;
