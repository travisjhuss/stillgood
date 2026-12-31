import { eq } from "drizzle-orm";
import { cache } from "react";
import { db } from "@/db/client";
import { stores } from "@/db/schema";

/** Returns a person's own store with its private address, or undefined. For its owner only. */
export function findOwnStore(ownerId: string) {
  return db.query.stores.findFirst({ where: eq(stores.ownerId, ownerId) });
}

/**
 * Returns what anyone may see of a store, or undefined. It lists its fields one
 * by one, so a private field added later stays private. Cached, so a page and
 * its title ask once.
 */
export const findPublicStore = cache((slug: string) =>
  db.query.stores.findFirst({
    columns: { id: true, name: true, slug: true, bio: true, aestheticTags: true, theme: true },
    where: eq(stores.slug, slug),
  }),
);
