import { randomUUID } from "node:crypto";
import { db } from "@/db/client";
import { listings, measurements, photos, stores, users } from "@/db/schema";
import { findPhotoSlot } from "../photo-slots";

type ListingColumns = typeof listings.$inferInsert;
type StoreColumns = typeof stores.$inferInsert;

/** Adds a store straight to the test database, without going through sign-up. */
export async function addTestStore(name: string, changes: Partial<StoreColumns> = {}) {
  const id = randomUUID();
  await db.insert(users).values({
    id,
    name: id,
    username: id,
    email: `${id}@example.com`,
    emailVerified: true,
  });
  const [store] = await db
    .insert(stores)
    .values({
      ownerId: id,
      name,
      slug: id,
      bio: "Test bio.",
      aestheticTags: [],
      shipFromStreet: "100 Example Street",
      shipFromCity: "Chicago",
      shipFromState: "IL",
      shipFromZip: "60601",
      ...changes,
    })
    .returning();
  if (!store) throw new Error("The test store was not added.");
  return store;
}

/** A hold by someone else, because the database refuses a reserved item without one. */
const createHold = () => ({ reservedBy: "another buyer", reservedUntil: new Date(Date.now() + 600_000) });

/** Adds an item with a front photo straight to the test database. It is published unless changed. */
export async function addTestItem(
  storeId: string,
  changes: Partial<ListingColumns> = {},
  inches: Record<string, number> = {},
  photoUrl = `/local-photos/${randomUUID()}.jpg`,
) {
  const [listing] = await db
    .insert(listings)
    .values({
      storeId,
      status: "published",
      name: "Plain shirt",
      description: "Cotton.",
      category: "tops",
      era: "1980s",
      condition: "good",
      priceCents: 5000,
      packageWeightOz: 16,
      publishedAt: new Date(),
      ...(changes.status === "reserved" ? createHold() : {}),
      ...changes,
    })
    .returning();
  if (!listing) throw new Error("The test item was not added.");

  const slot = findPhotoSlot(1);
  if (slot) {
    await db.insert(photos).values({
      listingId: listing.id,
      position: slot.position,
      type: slot.type,
      imageUrl: photoUrl,
      description: `Front of ${listing.name}`,
    });
  }
  for (const [name, value] of Object.entries(inches)) {
    await db.insert(measurements).values({ listingId: listing.id, name, inches: value });
  }
  return listing;
}
