import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it } from "vitest";
import { db, pool } from "@/db/client";
import { checkouts, holdCooldowns, listings } from "@/db/schema";
import { emptyDatabase } from "@/db/testing/empty-database";
import { findPublicItem, searchItems } from "@/features/listings/shop-queries";
import { readShopParams, toShopFilters } from "@/features/listings/shop-filters";
import { addTestItem, addTestStore } from "@/features/listings/testing/published-items";
import { extendHold, findOwnHold, findWaitSeconds, startHold, type Buyer } from "./holds";
import { saveBuyerDetails } from "./save-buyer-details";
import { createDetails, createGuest, passMinutes, readListing } from "./testing/buyers";

const HELD = { outcome: "held" };
const refused = (reason: string) => ({ outcome: "refused", reason });

beforeEach(async () => {
  await emptyDatabase();
});
afterAll(() => pool.end());

async function addItem(changes: Partial<typeof listings.$inferInsert> = {}) {
  const store = await addTestStore("Hold Store");
  return { store, item: await addTestItem(store.id, changes) };
}

const withAccount = (id: string, email = `${id}@example.com`): Buyer => ({
  ...createGuest(),
  account: { id, email },
});

describe("holding an item", () => {
  it("gives the item to exactly one of many buyers at the same moment", async () => {
    const { item } = await addItem();
    const buyers = Array.from({ length: 12 }, createGuest);
    const results = await Promise.all(buyers.map((buyer) => startHold(buyer, item.id)));

    expect(results.filter(({ outcome }) => outcome === "held")).toHaveLength(1);
    expect(results.filter(({ outcome }) => outcome === "refused")).toHaveLength(11);
    const winner = buyers[results.findIndex(({ outcome }) => outcome === "held")];
    expect((await readListing(item.id)).reservedBy).toBe(winner?.visitorKey);
    expect(await db.select().from(checkouts)).toHaveLength(1);
  });

  it("lasts 10 minutes, and pressing Buy again does not restart it", async () => {
    const { item } = await addItem();
    const buyer = createGuest();
    expect(await startHold(buyer, item.id)).toEqual(HELD);
    await passMinutes(item.id, 4);
    expect(await startHold(buyer, item.id)).toEqual(HELD);

    const { secondsLeft } = (await findOwnHold(buyer.visitorKey, item.id)) ?? { secondsLeft: 0 };
    expect(secondsLeft).toBeGreaterThan(5 * 60);
    expect(secondsLeft).toBeLessThanOrEqual(6 * 60);
    expect(await db.select().from(checkouts)).toHaveLength(1);
  });

  it("hides the item from the shop, and never says who holds it", async () => {
    const { item } = await addItem();
    const buyer = createGuest();
    await startHold(buyer, item.id);

    expect((await searchItems(toShopFilters(readShopParams({})))).items).toEqual([]);
    const seen = await findPublicItem(item.id, createGuest().visitorKey);
    expect(seen?.availability).toBe("held");
    expect(JSON.stringify(seen)).not.toContain(buyer.visitorKey);
    expect((await findPublicItem(item.id, buyer.visitorKey))?.availability).toBe("held-by-you");
  });

  it("frees the item for others the moment it ends", async () => {
    const { item } = await addItem();
    await startHold(createGuest(), item.id);
    const next = createGuest();
    expect(await startHold(next, item.id)).toEqual(refused("unavailable"));
    await passMinutes(item.id, 10);
    expect((await searchItems(toShopFilters(readShopParams({})))).items).toHaveLength(1);
    expect(await startHold(next, item.id)).toEqual(HELD);
  });

  it.each(["draft", "sold", "removed"] as const)("refuses a %s item", async (status) => {
    const { item } = await addItem({ status });
    expect(await startHold(createGuest(), item.id)).toEqual(refused("unavailable"));
  });

  it("refuses an address that is not an item", async () => {
    expect(await startHold(createGuest(), "' or 1=1 --")).toEqual(refused("unavailable"));
  });

  it("refuses an item that is too heavy to ship, and leaves it for sale", async () => {
    const { item } = await addItem({ packageWeightOz: 21 * 16 });
    expect(await startHold(createGuest(), item.id)).toEqual(refused("unavailable"));
    expect((await readListing(item.id)).status).toBe("published");
  });

  it("does not let sellers buy their own items", async () => {
    const { item, store } = await addItem();
    expect(await startHold(withAccount(store.ownerId), item.id)).toEqual(refused("own-item"));
  });

  it("fixes the price from the database, so a later edit does not change it", async () => {
    const { item } = await addItem({ priceCents: 8500, packageWeightOz: 20 });
    await startHold(createGuest(), item.id);
    await db.update(listings).set({ priceCents: 100 }).where(eq(listings.id, item.id));
    expect(await db.query.checkouts.findFirst()).toMatchObject({
      itemPriceCents: 8500,
      shippingCents: 1100,
    });
  });
});

describe("the extension", () => {
  it("adds 10 minutes once, also for two taps at the same moment", async () => {
    const { item } = await addItem();
    const buyer = createGuest();
    await startHold(buyer, item.id);
    await passMinutes(item.id, 9);

    const results = await Promise.all([1, 2].map(() => extendHold(buyer.visitorKey, item.id)));
    expect(results.filter((seconds) => seconds !== null)).toHaveLength(1);
    const hold = await findOwnHold(buyer.visitorKey, item.id);
    expect(hold?.isExtended).toBe(true);
    expect(hold?.secondsLeft).toBeGreaterThan(10 * 60);
    expect(hold?.secondsLeft).toBeLessThanOrEqual(11 * 60);
    expect(await extendHold(buyer.visitorKey, item.id)).toBeNull();
  });

  it("is only for the buyer holding the item, while the hold runs", async () => {
    const { item } = await addItem();
    const buyer = createGuest();
    await startHold(buyer, item.id);
    expect(await extendHold(createGuest().visitorKey, item.id)).toBeNull();
    await passMinutes(item.id, 10);
    expect(await extendHold(buyer.visitorKey, item.id)).toBeNull();
  });
});

describe("the wait after a hold", () => {
  it("lasts 30 minutes from the end of the hold, for this item only", async () => {
    const { item, store } = await addItem();
    const other = await addTestItem(store.id);
    const buyer = createGuest();
    await startHold(buyer, item.id);
    await passMinutes(item.id, 10);

    expect(await startHold(buyer, item.id)).toEqual(refused("wait"));
    expect(await startHold(buyer, other.id)).toEqual(HELD);
    await passMinutes(item.id, 29);
    expect(await startHold(buyer, item.id)).toEqual(refused("wait"));
    await passMinutes(item.id, 1);
    expect(await startHold(buyer, item.id)).toEqual(HELD);
  });

  it("moves with the extension", async () => {
    const { item } = await addItem();
    const buyer = createGuest();
    await startHold(buyer, item.id);
    await extendHold(buyer.visitorKey, item.id);
    await passMinutes(item.id, 49);
    expect(await startHold(buyer, item.id)).toEqual(refused("wait"));
    await passMinutes(item.id, 1);
    expect(await startHold(buyer, item.id)).toEqual(HELD);
  });

  it("follows an account to another browser", async () => {
    const { item } = await addItem();
    const account = await addTestStore("Buyer's own store");
    await startHold(withAccount(account.ownerId, "Same@example.com"), item.id);
    await passMinutes(item.id, 10);
    const again = withAccount(account.ownerId, "same@example.com");
    expect(await startHold(again, item.id)).toEqual(refused("wait"));
  });

  it("follows a guest's email to another browser, and ends at the same time", async () => {
    const { item } = await addItem();
    const [first, second] = [createGuest(), createGuest()];
    await startHold(first, item.id);
    await saveBuyerDetails(first, item.id, createDetails("Guest@example.com"));
    await passMinutes(item.id, 25);

    expect(await startHold(second, item.id)).toEqual(HELD);
    const details = createDetails("guest@example.com");
    expect(await saveBuyerDetails(second, item.id, details)).toBe("wait");
    // The item goes straight back on sale, and the second browser waits the same 15 minutes.
    expect((await readListing(item.id)).status).toBe("published");
    const seconds = await findWaitSeconds(second.visitorKey, undefined, item.id);
    expect(seconds).toBeGreaterThan(14 * 60);
    expect(seconds).toBeLessThanOrEqual(15 * 60);
  });
});

describe("the limit of three holds", () => {
  async function addItems(amount: number) {
    const { store } = await addItem({ status: "draft" });
    return Promise.all(Array.from({ length: amount }, () => addTestItem(store.id)));
  }

  it("stops at three, even for requests at the same moment", async () => {
    const items = await addItems(6);
    const buyer = createGuest();
    const results = await Promise.all(items.map(({ id }) => startHold(buyer, id)));
    expect(results.filter(({ outcome }) => outcome === "held")).toHaveLength(3);
    expect(results.filter((result) => "reason" in result && result.reason === "limit")).toHaveLength(3);
  });

  it("makes room when a hold ends", async () => {
    const [a, b, c, d] = await addItems(4);
    if (!a || !b || !c || !d) throw new Error("Items are missing.");
    const buyer = createGuest();
    for (const { id } of [a, b, c]) await startHold(buyer, id);
    expect(await startHold(buyer, d.id)).toEqual(refused("limit"));
    await passMinutes(a.id, 10);
    expect(await startHold(buyer, d.id)).toEqual(HELD);
  });

  it("counts an account's holds in every browser", async () => {
    const items = await addItems(4);
    const { ownerId } = await addTestStore("Buyer's own store");
    const results = [];
    for (const { id } of items) results.push(await startHold(withAccount(ownerId), id));
    expect(results).toEqual([HELD, HELD, HELD, refused("limit")]);
  });
});

describe("saving the buyer's details", () => {
  it("is only for the buyer holding the item", async () => {
    const { item } = await addItem();
    const buyer = createGuest();
    await startHold(buyer, item.id);
    expect(await saveBuyerDetails(createGuest(), item.id, createDetails())).toBe("not-held");
    expect((await db.query.checkouts.findFirst())?.email).toBeNull();

    expect(await saveBuyerDetails(buyer, item.id, createDetails())).toBe("saved");
    await passMinutes(item.id, 10);
    expect(await saveBuyerDetails(buyer, item.id, createDetails("new@example.com"))).toBe(
      "not-held",
    );
    expect((await db.query.checkouts.findFirst())?.email).toBe("buyer@example.com");
  });

  it("stops a seller who signs in halfway through", async () => {
    const { item, store } = await addItem();
    const guest = createGuest();
    await startHold(guest, item.id);
    const seller = { ...guest, account: { id: store.ownerId, email: "seller@example.com" } };
    expect(await saveBuyerDetails(seller, item.id, createDetails())).toBe("own-item");
    expect((await readListing(item.id)).status).toBe("published");
    expect(await db.select().from(holdCooldowns)).toHaveLength(1);
  });
});
