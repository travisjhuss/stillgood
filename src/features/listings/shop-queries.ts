import { and, asc, count, desc, eq, exists, gte, inArray, isNotNull, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db/client";
import { listings, measurements, photos, stores } from "@/db/schema";
import { toItem, type Item } from "./item";
import { currentStatus, isForSale } from "./listing-availability";
import { isListingId } from "./own-listing";
import { FRONT_POSITION } from "./photo-slots";
import type { InchesRange, ShopFilters, SortKey } from "./shop-filters";

// What anyone may see. Lists only show items that are for sale right now.

export const ITEMS_PER_PAGE = 24;

const hasFrontPhoto = and(eq(photos.listingId, listings.id), eq(photos.position, FRONT_POSITION));

const CARD_COLUMNS = {
  id: listings.id,
  name: listings.name,
  era: listings.era,
  size: listings.size,
  priceCents: listings.priceCents,
  photoUrl: photos.imageUrl,
  photoDescription: photos.description,
};

// The id settles ties, so an item never shows on two pages.
const ORDERS: Record<SortKey, SQL[]> = {
  newest: [desc(listings.publishedAt), desc(listings.id)],
  "price-low": [asc(listings.priceCents), desc(listings.id)],
  "price-high": [desc(listings.priceCents), desc(listings.id)],
};

/**
 * Returns one page of cards that fit the condition, and how many there are in
 * all. A page past the end, such as from an old link, gives the last one.
 */
async function listItems(condition: SQL | undefined, sort: SortKey, requestedPage: number) {
  const where = and(isForSale, condition);
  const [total] = await db
    .select({ count: count() })
    .from(listings)
    .innerJoin(photos, hasFrontPhoto)
    .where(where);
  const itemCount = total?.count ?? 0;
  const pageCount = Math.max(1, Math.ceil(itemCount / ITEMS_PER_PAGE));
  const page = Math.min(requestedPage, pageCount);

  const items = await db
    .select(CARD_COLUMNS)
    .from(listings)
    .innerJoin(photos, hasFrontPhoto)
    .where(where)
    .orderBy(...ORDERS[sort])
    .limit(ITEMS_PER_PAGE)
    .offset((page - 1) * ITEMS_PER_PAGE);
  return { items, itemCount, page, pageCount };
}

export type ItemCardData = Awaited<ReturnType<typeof listItems>>["items"][number];

/** Finds published items for the shop page. */
export function searchItems(filters: ShopFilters) {
  const { search, category, era, minPriceCents, maxPriceCents } = filters;
  const condition = and(
    search ? matchesSearch(search) : undefined,
    category ? eq(listings.category, category) : undefined,
    era ? eq(listings.era, era) : undefined,
    minPriceCents === null ? undefined : gte(listings.priceCents, minPriceCents),
    maxPriceCents === null ? undefined : lte(listings.priceCents, maxPriceCents),
    ...filters.measurements.map(matchesInches),
  );
  return listItems(condition, filters.sort, filters.page);
}

/** Lists a store's published items, newest first, without the featured ones shown above them. */
export function listStoreItems(storeId: string, page: number) {
  const condition = and(eq(listings.storeId, storeId), isNull(listings.featuredPosition));
  return listItems(condition, "newest", page);
}

/** Lists a store's featured items in the seller's order. Sold and removed ones drop out. */
export function listFeaturedItems(storeId: string): Promise<ItemCardData[]> {
  return db
    .select(CARD_COLUMNS)
    .from(listings)
    .innerJoin(photos, hasFrontPhoto)
    .where(and(isForSale, eq(listings.storeId, storeId), isNotNull(listings.featuredPosition)))
    .orderBy(asc(listings.featuredPosition));
}

/**
 * Needs every word to match. Each way of reading the words is tried: "english"
 * finds other forms of a word, and "simple" keeps short sizes such as "S".
 */
function matchesSearch(text: string): SQL | undefined {
  return or(
    sql`${listings.search} @@ websearch_to_tsquery('english', ${text})`,
    sql`${listings.search} @@ websearch_to_tsquery('simple', ${text})`,
  );
}

function matchesInches({ name, min, max }: InchesRange): SQL {
  return exists(
    db
      .select({ found: sql`1` })
      .from(measurements)
      .where(
        and(
          eq(measurements.listingId, listings.id),
          eq(measurements.name, name),
          min === undefined ? undefined : gte(measurements.inches, min),
          max === undefined ? undefined : lte(measurements.inches, max),
        ),
      ),
  );
}

/** What a visitor can do with an item. "held-by-you" means this browser is checking out with it. */
export type Availability = "for-sale" | "held" | "held-by-you" | "sold";

const AVAILABILITY = { published: "for-sale", reserved: "held", sold: "sold" } as const;

/**
 * Returns an item for its public page and whether it can be bought, or null. Drafts and
 * removed items stay hidden. Cached, so a page and its title ask once.
 */
export const findPublicItem = cache(
  async (
    listingId: string,
    visitorKey: string | null = null,
  ): Promise<{ item: Item; availability: Availability } | null> => {
    if (!isListingId(listingId)) return null;
    const listing = await db.query.listings.findFirst({
      columns: { search: false },
      extras: { currentStatus: currentStatus.as("current_status") },
      where: and(
        eq(listings.id, listingId),
        inArray(listings.status, ["published", "reserved", "sold"]),
      ),
      with: {
        photos: { orderBy: asc(photos.position) },
        measurements: true,
        store: { columns: { name: true, slug: true } },
      },
    });
    const item = listing && toItem(listing);
    if (!item || listing.currentStatus === "draft" || listing.currentStatus === "removed") {
      return null;
    }

    const availability = AVAILABILITY[listing.currentStatus];
    const isTheirs = availability === "held" && listing.reservedBy === visitorKey;
    return { item, availability: isTheirs ? "held-by-you" : availability };
  },
);

/** Lists every store with a published item from A to Z, with a count and its three newest photos. */
export async function listOpenStores() {
  const ranked = db
    .select({
      storeId: listings.storeId,
      photoUrl: photos.imageUrl,
      place: sql<number>`row_number() over (partition by ${listings.storeId} order by ${listings.publishedAt} desc, ${listings.id} desc)`.as(
        "place",
      ),
    })
    .from(listings)
    .innerJoin(photos, hasFrontPhoto)
    .where(isForSale)
    .as("ranked");

  return db
    .select({
      name: stores.name,
      slug: stores.slug,
      itemCount: count(),
      photoUrls: sql<string[]>`array_agg(${ranked.photoUrl} order by ${ranked.place}) filter (where ${ranked.place} <= 3)`,
    })
    .from(stores)
    .innerJoin(ranked, eq(ranked.storeId, stores.id))
    .groupBy(stores.id)
    .orderBy(asc(sql`lower(${stores.name})`));
}

/** Returns every store that can be store of the week, in the order they were opened. */
export function listFeaturableStores() {
  const newest = db
    .selectDistinctOn([listings.storeId], {
      storeId: listings.storeId,
      photoUrl: photos.imageUrl,
      photoDescription: photos.description,
    })
    .from(listings)
    .innerJoin(photos, hasFrontPhoto)
    .where(isForSale)
    .orderBy(listings.storeId, desc(listings.publishedAt))
    .as("newest");

  return db
    .select({
      name: stores.name,
      slug: stores.slug,
      bio: stores.bio,
      photoUrl: newest.photoUrl,
      photoDescription: newest.photoDescription,
    })
    .from(stores)
    .innerJoin(newest, eq(newest.storeId, stores.id))
    .orderBy(asc(stores.createdAt), asc(stores.id));
}

export type FeaturableStore = Awaited<ReturnType<typeof listFeaturableStores>>[number];
export type OpenStore = Awaited<ReturnType<typeof listOpenStores>>[number];
