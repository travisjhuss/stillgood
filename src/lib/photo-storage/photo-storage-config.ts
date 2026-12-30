/** Read-write tokens look like "vercel_blob_rw_<store id>_<secret>". */
const TOKEN_STORE_ID_PATTERN = /^vercel_blob_rw_([A-Za-z0-9]+)_/;
const STORE_ID_PREFIX = /^store_/;

export type PhotoStorageConfig =
  | { method: "blob"; /** The web host photos are served from. */ host: string }
  | { method: "folder" };

/**
 * Reads the photo storage settings. Vercel adds BLOB_STORE_ID by itself. A
 * computer uses a token instead, or saves to a local folder without one. Stops
 * with a clear error on Vercel, because files saved there would be lost.
 */
export function readPhotoStorageConfig(
  env: Record<string, string | undefined> = process.env,
): PhotoStorageConfig {
  const storeId =
    env.BLOB_STORE_ID?.replace(STORE_ID_PREFIX, "") ||
    TOKEN_STORE_ID_PATTERN.exec(env.BLOB_READ_WRITE_TOKEN ?? "")?.[1];
  if (storeId) {
    return { method: "blob", host: `${storeId.toLowerCase()}.public.blob.vercel-storage.com` };
  }

  if (env.BLOB_READ_WRITE_TOKEN) throw new Error("BLOB_READ_WRITE_TOKEN is not a Blob token.");
  if (env.VERCEL) throw new Error("No Vercel Blob store is connected, so photos cannot be saved.");
  return { method: "folder" };
}
