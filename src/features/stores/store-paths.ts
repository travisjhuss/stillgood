/** Addresses of the store setup pages. */
export const STORE_PATHS = { home: "/sell", create: "/sell/store", edit: "/sell/store/edit" } as const;

/** Returns the address of a store's public page. */
export function publicStorePath(slug: string): string {
  return `/stores/${slug}`;
}
