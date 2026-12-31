import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db, pool } from "@/db/client";
import { listingStatus, photos } from "@/db/schema";
import { emptyDatabase } from "@/db/testing/empty-database";
import { readShopParams, toShopFilters } from "./shop-filters";
import {
  ITEMS_PER_PAGE,
  findPublicItem,
  listFeaturableStores,
  listOpenStores,
  listStoreItems,
  searchItems,
} from "./shop-queries";
import { addTestItem, addTestStore } from "./testing/published-items";

const NOT_FOR_SALE = listingStatus.enumValues.filter((status) => status !== "published");
/** Buyers can open these from a link, to read why they cannot buy the item. */
const WITH_PAGE = { reserved: "held", sold: "sold" } as Partial<Record<string, string>>;

beforeEach(async () => {
  await emptyDatabase();
});
afterAll(() => pool.end());

/** Searches with an address such as { q: "suede" } and returns the names found. */
async function findNames(address: Record<string, string>) {
  const { items } = await searchItems(toShopFilters(readShopParams(address)));
  return items.map(({ name }) => name);
}

describe("who can see what", () => {
  it.each(NOT_FOR_SALE)("never lists a %s item for sale", async (status) => {
    const store = await addTestStore("Hidden Store");
    const listing = await addTestItem(store.id, { status, name: "Secret coat" });

    const found = await findPublicItem(listing.id);
    expect(found?.availability).toBe(WITH_PAGE[status]);
    expect(await findNames({})).toEqual([]);
    expect(await findNames({ q: "secret" })).toEqual([]);
    expect((await listStoreItems(store.id, 1)).items).toEqual([]);
    expect(await listOpenStores()).toEqual([]);
    expect(await listFeaturableStores()).toEqual([]);
  });

  it("shows a published item without private store details", async () => {
    const store = await addTestStore("Open Store");
    const { id } = await addTestItem(store.id, { name: "Coat" });
    const item = await findPublicItem(id);
    expect(item).toMatchObject({
      availability: "for-sale",
      item: { name: "Coat", store: { name: "Open Store", slug: store.slug } },
    });
    expect(JSON.stringify(item)).not.toContain("100 Example Street");
    expect(JSON.stringify(item)).not.toContain(store.ownerId + "@");
  });

  it("hides a photo until it has a description", async () => {
    const store = await addTestStore("Open Store");
    const { id } = await addTestItem(store.id);
    await db.insert(photos).values({ listingId: id, position: 3, type: "tag", imageUrl: "/x.jpg" });
    expect((await findPublicItem(id))?.item.photos).toHaveLength(1);
    await db.update(photos).set({ description: "Union tag" }).where(eq(photos.position, 3));
    expect((await findPublicItem(id))?.item.photos).toHaveLength(2);
  });

  it("treats a made-up item address as not found", async () => {
    expect(await findPublicItem("' or 1=1 --")).toBeNull();
  });
});

describe("searching", () => {
  beforeEach(async () => {
    const store = await addTestStore("Search Store");
    await addTestItem(
      store.id,
      { name: "Fringe jacket", category: "outerwear", era: "1970s", size: "M", priceCents: 8500, materials: "Suede" },
      { "pit-to-pit": 20 },
    );
    await addTestItem(
      store.id,
      { name: "Car coat", category: "outerwear", era: "1960s", size: "S", priceCents: 12000 },
      { "pit-to-pit": 23.5 },
    );
    await addTestItem(store.id, { name: "Silk scarf", category: "accessories", era: "unsure", priceCents: 2200 });
  });

  it.each([
    ["other forms of a word", "jackets", ["Fringe jacket"]],
    ["materials", "suede", ["Fringe jacket"]],
    ["an era", "1970s", ["Fringe jacket"]],
    ["a short era", "70s", ["Fringe jacket"]],
    ["a size that is also part of a word", "s", ["Car coat"]],
    ["a category", "outerwear", ["Car coat", "Fringe jacket"]],
    ["every word at once", "suede coat", []],
    ["symbols", "'; drop table listings; -- & | !", []],
  ])("handles %s", async (_kind, search, names) => {
    expect((await findNames({ q: search })).toSorted()).toEqual(names);
  });

  it("filters by category, era and price, including the ends of the range", async () => {
    expect(await findNames({ category: "accessories" })).toEqual(["Silk scarf"]);
    expect(await findNames({ era: "1960s" })).toEqual(["Car coat"]);
    expect(await findNames({ "min-price": "22", "max-price": "85" })).toEqual([
      "Silk scarf",
      "Fringe jacket",
    ]);
  });

  it("filters by the chosen category's measurements", async () => {
    const range = { "pit-to-pit-min": "19", "pit-to-pit-max": "21" };
    expect(await findNames({ category: "outerwear", ...range })).toEqual(["Fringe jacket"]);
    // Without a category these mean nothing, so they are ignored.
    expect(await findNames(range)).toHaveLength(3);
  });

  it("sorts by newest and by price", async () => {
    expect(await findNames({})).toEqual(["Silk scarf", "Car coat", "Fringe jacket"]);
    expect(await findNames({ sort: "price-low" })).toEqual(["Silk scarf", "Fringe jacket", "Car coat"]);
    expect(await findNames({ sort: "price-high" })).toEqual(["Car coat", "Fringe jacket", "Silk scarf"]);
  });

  it("ignores parts of the address that make no sense", async () => {
    const nonsense = { category: "constructor", era: "2090s", "min-price": "abc", page: "-1", sort: "x" };
    expect(await findNames(nonsense)).toHaveLength(3);
    expect(await findNames({ page: "999" })).toHaveLength(3);
  });
});

it("splits a long list into pages without repeats", async () => {
  const store = await addTestStore("Big Store");
  const publishedAt = new Date();
  for (let index = 0; index <= ITEMS_PER_PAGE; index += 1) {
    await addTestItem(store.id, { name: `Item ${index}`, publishedAt });
  }
  const first = await listStoreItems(store.id, 1);
  const second = await listStoreItems(store.id, 2);
  expect(first).toMatchObject({ itemCount: ITEMS_PER_PAGE + 1, pageCount: 2 });
  const ids = [...first.items, ...second.items].map(({ id }) => id);
  expect(new Set(ids).size).toBe(ITEMS_PER_PAGE + 1);
});

it("lists stores from A to Z with a count and at most three photos", async () => {
  const zebra = await addTestStore("Zebra");
  const apple = await addTestStore("apple");
  await addTestStore("Empty Store");
  await addTestItem(zebra.id);
  for (let index = 0; index < 4; index += 1) await addTestItem(apple.id);

  const openStores = await listOpenStores();
  expect(openStores).toMatchObject([
    { name: "apple", itemCount: 4 },
    { name: "Zebra", itemCount: 1 },
  ]);
  expect(openStores.map(({ photoUrls }) => photoUrls.length)).toEqual([3, 1]);
});
