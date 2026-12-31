import { eq } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, pool } from "@/db/client";
import { stores, users } from "@/db/schema";
import { createSignedInAccount } from "@/features/accounts/testing/test-accounts";
import { createStoreAction, updateStoreAction } from "./store-actions";
import { findPublicStore } from "./store-queries";
import type { StoreFormValues } from "./store-rules";
import { createStoreSlug } from "./store-slug";
import { VALID_STORE_FORM } from "./testing/test-stores";

const request = vi.hoisted(() => ({ cookie: "" }));

// Stands in for Next.js, which provides these only while it handles a request.
vi.mock("next/server", () => ({ after: (task: Promise<unknown>) => task }));
vi.mock("next/headers", () => ({ headers: async () => new Headers({ cookie: request.cookie }) }));
vi.mock("next/cache", () => ({ revalidatePath: () => {} }));
vi.mock("next/navigation", () => ({
  redirect: (path: string) => {
    throw new Error(`redirected to ${path}`);
  },
}));

beforeEach(() => {
  request.cookie = "";
});
afterAll(() => pool.end());

let storeCount = 0;
/** Makes a valid form with a store name no other test uses. */
function newStoreForm(changes: Partial<StoreFormValues> = {}): StoreFormValues {
  storeCount += 1;
  return { ...VALID_STORE_FORM, name: `Test Store ${storeCount}`, ...changes };
}

/** Sends a form to an action. Returns its result, or the address it redirects to. */
async function send(action: typeof createStoreAction, values: Record<string, string>) {
  const form = new FormData();
  for (const [name, value] of Object.entries(values)) form.set(name, value);
  try {
    return await action({ values: VALID_STORE_FORM }, form);
  } catch (error) {
    return error instanceof Error ? error.message : error;
  }
}

async function signInAsNewSeller() {
  const { cookie, email } = await createSignedInAccount();
  request.cookie = cookie;
  const user = await db.query.users.findFirst({ where: eq(users.email, email) });
  if (!user) throw new Error("The test account was not created.");
  return { cookie, id: user.id };
}

const findStoreNamed = (name: string) =>
  db.query.stores.findFirst({ where: eq(stores.name, name) });
const NAME_TAKEN = { errors: [{ fieldId: "name", message: expect.stringContaining("taken") }] };

describe("creating a store", () => {
  it("works for a signed-in seller", async () => {
    const seller = await signInAsNewSeller();
    const form = newStoreForm();
    expect(await send(createStoreAction, form)).toBe("redirected to /sell");
    expect(await findStoreNamed(form.name)).toMatchObject({
      ownerId: seller.id,
      slug: createStoreSlug(form.name),
      aestheticTags: ["western", "70s"],
    });
  });

  it("refuses someone who is signed out", async () => {
    const form = newStoreForm();
    expect(await send(createStoreAction, form)).toBe("redirected to /sign-in");
    expect(await findStoreNamed(form.name)).toBeUndefined();
  });

  it("refuses an account whose email is not confirmed", async () => {
    const seller = await signInAsNewSeller();
    await db.update(users).set({ emailVerified: false }).where(eq(users.id, seller.id));
    const form = newStoreForm();
    expect(await send(createStoreAction, form)).toBe("redirected to /sign-in");
    expect(await findStoreNamed(form.name)).toBeUndefined();
  });

  it("allows one store per account, even for requests at the same moment", async () => {
    const seller = await signInAsNewSeller();
    await Promise.all([1, 2, 3].map(() => send(createStoreAction, newStoreForm())));
    const owned = await db.query.stores.findMany({ where: eq(stores.ownerId, seller.id) });
    expect(owned).toHaveLength(1);
  });

  it("refuses a name or web address that is taken", async () => {
    await signInAsNewSeller();
    const { name } = newStoreForm();
    await send(createStoreAction, newStoreForm({ name }));

    await signInAsNewSeller();
    const sameName = await send(createStoreAction, newStoreForm({ name: name.toUpperCase() }));
    expect(sameName).toMatchObject(NAME_TAKEN);
    const sameAddress = await send(createStoreAction, newStoreForm({ name: `${name}!` }));
    expect(sameAddress).toMatchObject(NAME_TAKEN);
  });

  it("explains mistakes and keeps what was typed", async () => {
    await signInAsNewSeller();
    const form = newStoreForm({ zip: "606" });
    expect(await send(createStoreAction, form)).toEqual({
      values: form,
      errors: [{ fieldId: "zip", message: "Enter a 5 digit ZIP code." }],
    });
  });
});

describe("editing a store", () => {
  it("lets the owner change it and keeps the web address", async () => {
    await signInAsNewSeller();
    const original = newStoreForm();
    await send(createStoreAction, original);
    const changed = newStoreForm({ bio: "New bio." });

    expect(await send(updateStoreAction, changed)).toMatchObject({ saved: true });
    expect(await findStoreNamed(changed.name)).toMatchObject({
      bio: "New bio.",
      slug: createStoreSlug(original.name),
    });
  });

  it("never changes someone else's store, even when the form names it", async () => {
    await signInAsNewSeller();
    const victimForm = newStoreForm();
    await send(createStoreAction, victimForm);
    const victim = await findStoreNamed(victimForm.name);

    const attacker = await signInAsNewSeller();
    const attack = {
      ...newStoreForm({ bio: "Hacked." }),
      id: victim?.id ?? "",
      ownerId: victim?.ownerId ?? "",
      slug: victim?.slug ?? "",
    };
    expect(await send(updateStoreAction, attack)).toBe("redirected to /sell/store");
    await send(createStoreAction, newStoreForm());
    await send(updateStoreAction, attack);

    expect(await findStoreNamed(victimForm.name)).toEqual(victim);
    expect(await findStoreNamed(attack.name)).toMatchObject({ ownerId: attacker.id });
  });

  it("refuses someone who is signed out", async () => {
    expect(await send(updateStoreAction, newStoreForm())).toBe("redirected to /sign-in");
  });
});

it("never includes the owner or the ship-from address in the public store", async () => {
  await signInAsNewSeller();
  const form = newStoreForm();
  await send(createStoreAction, form);
  expect(await findPublicStore(createStoreSlug(form.name))).toEqual({
    id: expect.any(String),
    name: form.name,
    slug: createStoreSlug(form.name),
    bio: form.bio,
    aestheticTags: ["western", "70s"],
    theme: null,
  });
});
