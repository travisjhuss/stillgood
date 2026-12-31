import { eq } from "drizzle-orm";
import { DatabaseError } from "pg";
import { db } from "@/db/client";
import {
  STORE_NAME_UNIQUE,
  STORE_OWNER_UNIQUE,
  STORE_SLUG_UNIQUE,
  stores,
} from "@/db/schema";
import type { StoreDetails } from "./store-rules";
import { createStoreSlug } from "./store-slug";
import type { StoreTheme } from "./store-theme";

const UNIQUE_VIOLATION = "23505";

export type SaveStoreResult = "saved" | "name-taken" | "already-has-store" | "no-store";

/**
 * Creates the owner's one store. The database refuses duplicates, rather than a
 * check beforehand, so two requests at the same moment cannot both succeed.
 */
export async function createStore(
  ownerId: string,
  details: StoreDetails,
): Promise<SaveStoreResult> {
  return explainDuplicates(async () => {
    const slug = createStoreSlug(details.name);
    await db.insert(stores).values({ ...toColumns(details), ownerId, slug });
    return "saved";
  });
}

/** Changes the owner's own store. The web address stays the same, so shared links keep working. */
export async function updateStore(
  ownerId: string,
  details: StoreDetails,
): Promise<SaveStoreResult> {
  return explainDuplicates(async () => {
    const saved = await db
      .update(stores)
      .set(toColumns(details))
      .where(eq(stores.ownerId, ownerId))
      .returning({ id: stores.id });
    return saved.length > 0 ? "saved" : "no-store";
  });
}

/** Changes the look of the owner's own store. Returns false if they have no store. */
export async function saveStoreTheme(ownerId: string, theme: StoreTheme): Promise<boolean> {
  const saved = await db
    .update(stores)
    .set({ theme })
    .where(eq(stores.ownerId, ownerId))
    .returning({ id: stores.id });
  return saved.length > 0;
}

function toColumns({ name, bio, tags, street, unit, city, state, zip }: StoreDetails) {
  return {
    name,
    bio,
    aestheticTags: tags,
    shipFromStreet: street,
    shipFromUnit: unit || null,
    shipFromCity: city,
    shipFromState: state,
    shipFromZip: zip,
  };
}

/** Turns the database's duplicate errors into results the form can explain. */
async function explainDuplicates(
  save: () => Promise<SaveStoreResult>,
): Promise<SaveStoreResult> {
  try {
    return await save();
  } catch (error) {
    // Drizzle wraps the driver's error, which names the rule that was broken.
    const cause = error instanceof Error ? error.cause : undefined;
    if (!(cause instanceof DatabaseError) || cause.code !== UNIQUE_VIOLATION) throw error;
    if (cause.constraint === STORE_OWNER_UNIQUE) return "already-has-store";
    if (cause.constraint === STORE_NAME_UNIQUE || cause.constraint === STORE_SLUG_UNIQUE) {
      return "name-taken";
    }
    throw error;
  }
}
