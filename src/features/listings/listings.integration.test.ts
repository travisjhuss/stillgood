import { existsSync } from "node:fs";
import path from "node:path";
import { eq, inArray } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, pool } from "@/db/client";
import { listings, photos, stores, users } from "@/db/schema";
import { createSignedInAccount } from "@/features/accounts/testing/test-accounts";
import { createStore } from "@/features/stores/save-store";
import { storeDetailsSchema } from "@/features/stores/store-rules";
import { VALID_STORE_FORM } from "@/features/stores/testing/test-stores";
import { deletePhotos } from "@/lib/photo-storage/photo-storage";
import {
  publishListingAction,
  removeListingAction,
  removePhotoAction,
  saveListingAction,
  savePhotoAction,
  startListingAction,
} from "./listing-actions";
import {
  TICKED,
  measurementFieldId,
  photoDescriptionFieldId,
  type ListingFormValues,
} from "./listing-form";
import { findOwnListing, listOwnListings } from "./listing-queries";
import { TINY_JPEG, VALID_LISTING_FORM } from "./testing/test-listings";

const request = vi.hoisted(() => ({ cookie: "" }));

// Stands in for Next.js, which provides these only while it handles a request.
vi.mock("next/server", () => ({ after: (task: Promise<unknown>) => task }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ cookie: request.cookie }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (to: string) => {
    throw new Error(`redirected to ${to}`);
  },
  notFound: () => {
    throw new Error("not found");
  },
}));

beforeEach(() => {
  request.cookie = "";
  vi.stubEnv("TEST_PAYOUTS_CONNECTED", "true");
});
afterAll(async () => {
  const saved = await db.select({ url: photos.imageUrl }).from(photos);
  await deletePhotos(saved.map(({ url }) => url));
  await pool.end();
});

/** Returns an action's result, or where it sent the person instead. */
async function outcomeOf<Result>(action: Promise<Result>): Promise<Result | string> {
  try {
    return await action;
  } catch (error) {
    return error instanceof Error ? error.message : String(error);
  }
}

let storeCount = 0;
async function signInAsNewSeller() {
  const { cookie, email } = await createSignedInAccount();
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user) throw new Error("The test account was not created.");
  storeCount += 1;
  const name = `Listing Test Store ${storeCount}`;
  await createStore(user.id, storeDetailsSchema.parse({ ...VALID_STORE_FORM, name }));
  request.cookie = cookie;
  return { id: user.id, cookie };
}

async function startDraft(): Promise<string> {
  const outcome = await outcomeOf(startListingAction());
  const id = /^redirected to \/sell\/listings\/(.+)\/edit$/.exec(String(outcome))?.[1];
  if (!id) throw new Error(`No draft was started: ${outcome}`);
  return id;
}

function sendForm(
  listingId: string,
  intent: "draft" | "preview" | "save",
  changes: Partial<ListingFormValues> = {},
  extra: Record<string, string> = {},
) {
  const values = { ...VALID_LISTING_FORM, ...changes };
  const { measurements, photoDescriptions, ...fields } = values;
  const form = new FormData();
  for (const [name, value] of Object.entries({ ...fields, ...extra, intent })) form.set(name, value);
  for (const [name, value] of Object.entries(measurements)) form.set(measurementFieldId(name), value);
  for (const [position, value] of Object.entries(photoDescriptions)) {
    form.set(photoDescriptionFieldId(Number(position)), value);
  }
  return outcomeOf(saveListingAction(listingId, { values }, form));
}

function sendPhoto(listingId: string, position: number, bytes: Buffer = TINY_JPEG) {
  const form = new FormData();
  form.set("photo", new File([new Uint8Array(bytes)], "photo.jpg", { type: "image/jpeg" }));
  return outcomeOf(savePhotoAction(listingId, position, form));
}

async function createPublishedItem(): Promise<string> {
  const id = await startDraft();
  await sendPhoto(id, 1);
  await sendPhoto(id, 2);
  await sendForm(id, "preview");
  expect(await outcomeOf(publishListingAction(id))).toBe(`redirected to /items/${id}`);
  return id;
}

const readListing = (id: string) =>
  db.query.listings.findFirst({
    where: eq(listings.id, id),
    with: { photos: true, measurements: true },
  });
const localFile = (url = "") => path.join(".photos", path.basename(url));

describe("drafts", () => {
  it("needs a signed-in seller with a store", async () => {
    expect(await outcomeOf(startListingAction())).toBe("redirected to /sign-in");
    const { cookie } = await createSignedInAccount();
    request.cookie = cookie;
    expect(await outcomeOf(startListingAction())).toBe("redirected to /sell/store");
  });

  it("uses a blank draft again, but never one with work in it", async () => {
    await signInAsNewSeller();
    const first = await startDraft();
    expect(await startDraft()).toBe(first);
    await sendPhoto(first, 1);
    const second = await startDraft();
    expect(second).not.toBe(first);
    await sendForm(second, "draft", { name: "Half done", price: "", measurements: {} });
    expect(await startDraft()).not.toBe(second);
  });

  it("saves with gaps, and stores money in whole cents", async () => {
    await signInAsNewSeller();
    const id = await startDraft();
    expect(await sendForm(id, "draft", { era: "", price: "19.99" })).toMatchObject({ saved: true });
    expect(await readListing(id)).toMatchObject({ status: "draft", era: null, priceCents: 1999 });
  });

  it("lists every problem before the preview and saves nothing", async () => {
    await signInAsNewSeller();
    const id = await startDraft();
    const state = await sendForm(id, "preview", { era: "", price: "0.50" });
    expect(state).toMatchObject({
      errors: [
        { fieldId: "photo-1" },
        { fieldId: "photo-2" },
        { fieldId: "era" },
        { fieldId: "price" },
      ],
    });
    expect(await readListing(id)).toMatchObject({ name: "" });
  });

  it("deletes a draft and its photo files", async () => {
    await signInAsNewSeller();
    const id = await startDraft();
    await sendPhoto(id, 1);
    const file = localFile((await readListing(id))?.photos[0]?.imageUrl);
    expect(existsSync(file)).toBe(true);
    expect(await outcomeOf(removeListingAction(id))).toBe("redirected to /sell");
    expect(await readListing(id)).toBeUndefined();
    expect(existsSync(file)).toBe(false);
  });
});

describe("publishing", () => {
  it("shows a complete listing to buyers and keeps its first date", async () => {
    await signInAsNewSeller();
    const id = await createPublishedItem();
    const published = await readListing(id);
    expect(published).toMatchObject({ status: "published", priceCents: 8500 });
    await outcomeOf(publishListingAction(id));
    expect((await readListing(id))?.publishedAt).toEqual(published?.publishedAt);
  });

  it("refuses while payouts are not connected", async () => {
    await signInAsNewSeller();
    const id = await startDraft();
    await sendPhoto(id, 1);
    await sendPhoto(id, 2);
    await sendForm(id, "preview");
    vi.stubEnv("TEST_PAYOUTS_CONNECTED", "");
    expect(await outcomeOf(publishListingAction(id))).toBe(
      `redirected to /sell/listings/${id}/preview`,
    );
    expect(await readListing(id)).toMatchObject({ status: "draft" });
  });

  it("cannot be switched on or skipped by what a request sends", async () => {
    await signInAsNewSeller();
    vi.stubEnv("TEST_PAYOUTS_CONNECTED", "");
    const id = await startDraft();
    await sendPhoto(id, 1);
    await sendPhoto(id, 2);
    await sendForm(id, "draft", {}, {
      status: "published",
      publishedAt: "2026-01-01",
      TEST_PAYOUTS_CONNECTED: "true",
    });
    await outcomeOf(publishListingAction(id));
    expect(await readListing(id)).toMatchObject({ status: "draft", publishedAt: null });
  });

  it("checks the saved listing again", async () => {
    await signInAsNewSeller();
    const id = await startDraft();
    await sendPhoto(id, 1);
    await sendPhoto(id, 2);
    await sendForm(id, "preview");
    await outcomeOf(removePhotoAction(id, 2));
    await outcomeOf(publishListingAction(id));
    expect(await readListing(id)).toMatchObject({ status: "draft" });
  });

  it("is refused by the database too if details are missing", async () => {
    await signInAsNewSeller();
    const id = await startDraft();
    const publish = db.update(listings).set({ status: "published" }).where(eq(listings.id, id));
    await expect(publish).rejects.toMatchObject({
      cause: { constraint: "listings_complete_check" },
    });
  });
});

describe("a published item", () => {
  it("can be changed, but not left incomplete, even with the draft button", async () => {
    await signInAsNewSeller();
    const id = await createPublishedItem();
    expect(await sendForm(id, "save", { price: "90" })).toMatchObject({ saved: true });
    expect(await sendForm(id, "draft", { price: "" })).toMatchObject({
      errors: [{ fieldId: "price" }],
    });
    expect(await readListing(id)).toMatchObject({ status: "published", priceCents: 9000 });
  });

  it("keeps its required photos, which can be replaced but not removed", async () => {
    await signInAsNewSeller();
    const id = await createPublishedItem();
    expect(await outcomeOf(removePhotoAction(id, 1))).toMatchObject({
      error: expect.stringContaining("needs this photo"),
    });

    const before = (await readListing(id))?.photos.find(({ position }) => position === 1);
    await sendPhoto(id, 1);
    const after = (await readListing(id))?.photos.find(({ position }) => position === 1);
    expect(after?.imageUrl).not.toBe(before?.imageUrl);
    expect(after?.description).toBe(before?.description);
    expect(existsSync(localFile(before?.imageUrl))).toBe(false);
  });

  it("is hidden but kept when removed, and cannot be changed after that", async () => {
    const seller = await signInAsNewSeller();
    const id = await createPublishedItem();
    expect(await outcomeOf(removeListingAction(id))).toBe("redirected to /sell");
    expect(await readListing(id)).toMatchObject({ status: "removed", photos: { length: 2 } });
    expect(await listOwnListings(seller.id)).toEqual([]);
    expect(await sendForm(id, "save")).toBe("not found");
    expect(await outcomeOf(publishListingAction(id))).toBe("not found");
  });
});

describe("photos", () => {
  it("refuses files that are not JPEGs, and places that do not exist", async () => {
    await signInAsNewSeller();
    const id = await startDraft();
    const script = Buffer.from("<script>alert(1)</script>");
    expect(await sendPhoto(id, 1, script)).toMatchObject({ error: expect.any(String) });
    expect(await sendPhoto(id, 1, Buffer.alloc(3_500_001, 0xff))).toMatchObject({
      error: expect.any(String),
    });
    for (const position of [0, 9, 1.5]) expect(await sendPhoto(id, position)).toBe("not found");
    expect((await readListing(id))?.photos).toEqual([]);
  });
});

describe("someone else's listing", () => {
  it.each(["draft", "published"] as const)("cannot be seen or changed: %s", async (kind) => {
    const owner = await signInAsNewSeller();
    let id: string;
    if (kind === "published") id = await createPublishedItem();
    else {
      id = await startDraft();
      await sendPhoto(id, 1);
    }
    const before = await readListing(id);

    const other = await signInAsNewSeller();
    for (const visitor of [other.cookie, ""]) {
      request.cookie = visitor;
      const refusal = visitor ? "not found" : "redirected to /sign-in";
      expect(await sendForm(id, "draft", { name: "Hacked" })).toBe(refusal);
      expect(await sendForm(id, "preview", { name: "Hacked" })).toBe(refusal);
      expect(await sendPhoto(id, 1)).toBe(refusal);
      expect(await outcomeOf(removePhotoAction(id, 1))).toBe(refusal);
      expect(await outcomeOf(publishListingAction(id))).toBe(refusal);
      await outcomeOf(removeListingAction(id));
    }
    expect(await readListing(id)).toEqual(before);
    expect(await findOwnListing(other.id, id)).toBeUndefined();
    expect(await findOwnListing(owner.id, id)).toBeDefined();
  });

  it("treats a made-up id as not found", async () => {
    const seller = await signInAsNewSeller();
    expect(await findOwnListing(seller.id, "' or 1=1 --")).toBeUndefined();
    expect(await sendForm("not-an-id", "draft")).toBe("not found");
  });
});

it("ignores a store id in the form", async () => {
  const victim = await signInAsNewSeller();
  const attacker = await signInAsNewSeller();
  const owned = await db.query.stores.findMany({
    where: inArray(stores.ownerId, [victim.id, attacker.id]),
  });
  const victimStore = owned.find(({ ownerId }) => ownerId === victim.id);
  const attackerStore = owned.find(({ ownerId }) => ownerId === attacker.id);
  const id = await startDraft();
  await sendForm(id, "draft", { brandUnknown: TICKED }, { storeId: victimStore?.id ?? "" });
  expect(await readListing(id)).toMatchObject({ storeId: attackerStore?.id });
});
