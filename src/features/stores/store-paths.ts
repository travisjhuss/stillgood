/** Addresses of the store setup pages. */
export const STORE_PATHS = {
  home: "/sell",
  create: "/sell/store",
  style: "/sell/store/style",
  edit: "/sell/store/edit",
} as const;

/** Address of the list of stores. */
export const STORES_PATH = "/stores";

/** Returns the address of a store's public page. */
export function publicStorePath(slug: string): string {
  return `${STORES_PATH}/${slug}`;
}
