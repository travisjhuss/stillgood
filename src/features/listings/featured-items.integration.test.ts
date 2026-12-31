import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, pool } from "@/db/client";
import { listings } from "@/db/schema";
import { emptyDatabase } from "@/db/testing/empty-database";
import { featureListing, unfeatureListing } from "./feature-listing";
import { setFeaturedAction } from "./listing-actions";
import { listOwnListings } from "./listing-queries";
import { removeListing } from "./save-listing";
import { listFeaturedItems, listStoreItems } from "./shop-queries";
import { addTestItem, addTestStore } from "./testing/published-items";

const visitor = vi.hoisted(() => ({ id: null as string | null }));

vi.mock("@/features/accounts/current-user", () => ({
  getCurrentUser: async () => visitor.id && { id: visitor.id, username: "tester" },
}));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirected to ${path}`);
  },
}));

beforeEach(async () => {
  visitor.id = null;
  await emptyDatabase();
});
afterAll(() => pool.end());

/** Adds a store with one published item for each name. */
async function addStoreWithItems(...names: string[]) {
  const { id, ownerId } = await addTestStore(`Store of ${names.join(" and ")}`);
  const ids: string[] = [];
  for (const name of names) ids.push((await addTestItem(id, { name })).id);
  const [first = "", second = "", third = "", fourth = ""] = ids;
  return { id, ownerId, ids, first, second, third, fourth };
}

const readFeatured = async (storeId: string) =>
  (await listFeaturedItems(storeId)).map(({ name }) => name);
const setStatus = (id: string, status: "reserved" | "sold") =>
  db
    .update(listings)
    .set(
      status === "reserved"
        ? { status, reservedBy: "a buyer", reservedUntil: new Date(Date.now() + 60_000) }
        : { status },
    )
    .where(eq(listings.id, id));

describe("featuring items", () => {
  it("shows them in the order they were added, and not again below", async () => {
    const store = await addStoreWithItems("Coat", "Vest", "Scarf");
    expect(await featureListing(store.ownerId, store.third)).toBe("saved");
    expect(await featureListing(store.ownerId, store.first)).toBe("saved");
    // A double tap changes nothing.
    expect(await featureListing(store.ownerId, store.third)).toBe("saved");

    expect(await readFeatured(store.id)).toEqual(["Scarf", "Coat"]);
    const { items } = await listStoreItems(store.id, 1);
    expect(items.map(({ name }) => name)).toEqual(["Vest"]);
  });

  it("stops at three, and makes room when one is taken off", async () => {
    const store = await addStoreWithItems("Coat", "Vest", "Scarf", "Boots");
    for (const id of store.ids.slice(0, 3)) await featureListing(store.ownerId, id);
    expect(await featureListing(store.ownerId, store.fourth)).toBe("full");
    expect(await readFeatured(store.id)).toEqual(["Coat", "Vest", "Scarf"]);

    expect(await unfeatureListing(store.ownerId, store.first)).toBe("saved");
    expect(await featureListing(store.ownerId, store.fourth)).toBe("saved");
    expect(await readFeatured(store.id)).toEqual(["Vest", "Scarf", "Boots"]);
  });

  it("stops at three even for requests at the same moment", async () => {
    const store = await addStoreWithItems("Coat", "Vest", "Scarf", "Boots", "Belt");
    const results = await Promise.all(store.ids.map((id) => featureListing(store.ownerId, id)));
    expect(results.filter((result) => result === "saved")).toHaveLength(3);
    expect(await readFeatured(store.id)).toHaveLength(3);
  });

  it("keeps the order of the seller's own list", async () => {
    const store = await addStoreWithItems("Coat", "Vest");
    const readOrder = async () => (await listOwnListings(store.ownerId)).map(({ id }) => id);
    const before = await readOrder();
    await featureListing(store.ownerId, store.first);
    expect(await readOrder()).toEqual(before);
  });

  it.each(["draft", "reserved", "sold", "removed"] as const)("refuses a %s listing", async (status) => {
    const store = await addStoreWithItems();
    const listing = await addTestItem(store.id, { status });
    expect(await featureListing(store.ownerId, listing.id)).toBe("not-found");
  });
});

describe("dropping out", () => {
  it("takes a removed item off and frees its place", async () => {
    const store = await addStoreWithItems("Coat", "Vest", "Scarf", "Boots");
    for (const id of store.ids.slice(0, 3)) await featureListing(store.ownerId, id);
    await removeListing(store.ownerId, store.first);
    expect(await readFeatured(store.id)).toEqual(["Vest", "Scarf"]);
    expect(await featureListing(store.ownerId, store.fourth)).toBe("saved");
    expect(await readFeatured(store.id)).toEqual(["Vest", "Scarf", "Boots"]);
  });

  it("hides an item on hold but keeps its place", async () => {
    const store = await addStoreWithItems("Coat", "Vest");
    for (const id of store.ids) await featureListing(store.ownerId, id);
    await setStatus(store.first, "reserved");
    expect(await readFeatured(store.id)).toEqual(["Vest"]);
  });

  it("cannot leave a sold item featured, because the database refuses", async () => {
    const store = await addStoreWithItems("Coat");
    await featureListing(store.ownerId, store.first);
    await expect(setStatus(store.first, "sold")).rejects.toMatchObject({
      cause: { constraint: "listings_featured_status_check" },
    });
  });

  it("cannot have a fourth place, because the database refuses", async () => {
    const store = await addStoreWithItems();
    await expect(addTestItem(store.id, { featuredPosition: 4 })).rejects.toMatchObject({
      cause: { constraint: "listings_featured_position_check" },
    });
  });
});

describe("permissions", () => {
  it("sends signed-out visitors to sign in", async () => {
    const store = await addStoreWithItems("Coat");
    await expect(setFeaturedAction(store.first, true)).rejects.toThrow("redirected to /sign-in");
    expect(await readFeatured(store.id)).toEqual([]);
  });

  it("lets only the owner feature an item or take it off", async () => {
    const store = await addStoreWithItems("Coat", "Vest");
    await featureListing(store.ownerId, store.first);
    const other = await addStoreWithItems("Boots");

    visitor.id = other.ownerId;
    expect(await setFeaturedAction(store.second, true)).toEqual({ error: expect.any(String) });
    await setFeaturedAction(store.first, false);
    expect(await setFeaturedAction("' or 1=1 --", true)).toEqual({ error: expect.any(String) });
    expect(await readFeatured(store.id)).toEqual(["Coat"]);
    expect(await readFeatured(other.id)).toEqual([]);

    visitor.id = store.ownerId;
    expect(await setFeaturedAction(store.second, true)).toEqual({});
    expect(await readFeatured(store.id)).toEqual(["Coat", "Vest"]);
  });
});
