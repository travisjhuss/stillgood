import { randomUUID } from "node:crypto";
import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { del, put } from "@vercel/blob";
import { LOCAL_PHOTO_FOLDER, LOCAL_PHOTO_PATH, findLocalPhotoFile } from "./local-photo-folder";
import { readPhotoStorageConfig } from "./photo-storage-config";

// The only file that talks to Vercel Blob. To change services, rewrite these two
// functions, the config beside them, and copy the existing files across.

const CONTENT_TYPE = "image/jpeg";
/** One year. Each photo gets a new address, so a saved copy never goes out of date. */
const CACHE_SECONDS = 31_536_000;

const config = readPhotoStorageConfig();

/** Saves a JPEG under an address nobody can guess, and returns that address. */
export async function storePhoto(photo: Buffer): Promise<string> {
  const fileName = `${randomUUID()}.jpg`;

  if (config.method === "folder") {
    await mkdir(LOCAL_PHOTO_FOLDER, { recursive: true });
    await writeFile(path.join(LOCAL_PHOTO_FOLDER, fileName), photo);
    return `${LOCAL_PHOTO_PATH}${fileName}`;
  }

  const { url } = await put(`photos/${fileName}`, photo, {
    access: "public",
    contentType: CONTENT_TYPE,
    cacheControlMaxAge: CACHE_SECONDS,
  });
  return url;
}

/**
 * Deletes photos that are no longer used. Never throws: the listing is already
 * saved by then, and a leftover file only takes up space.
 */
export async function deletePhotos(urls: string[]): Promise<void> {
  const blobUrls: string[] = [];
  const localFiles: string[] = [];
  for (const url of urls) {
    // The shared dev database can hold photos saved on someone's computer.
    if (!url.startsWith(LOCAL_PHOTO_PATH)) blobUrls.push(url);
    else localFiles.push(findLocalPhotoFile(url.slice(LOCAL_PHOTO_PATH.length)) ?? "");
  }

  try {
    if (blobUrls.length > 0 && config.method === "blob") await del(blobUrls);
    await Promise.all(localFiles.filter(Boolean).map((file) => rm(file, { force: true })));
  } catch (error) {
    console.error("Could not delete unused photos.", error);
  }
}
