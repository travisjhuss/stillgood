/**
 * Turns a store name into the last part of its web address, such as
 * "Moonrise Mercantile" into "moonrise-mercantile". Returns an empty string if
 * the name has no letters or numbers that can go in an address.
 */
export function createStoreSlug(name: string): string {
  return name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // Accents, now separate from their letters.
    .replace(/['’]/g, "")
    .replaceAll("&", " and ")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}
