import path from "node:path";

/** Where photos are saved when Vercel Blob is not set up. Ignored by git. */
export const LOCAL_PHOTO_FOLDER = ".photos";

/** The start of the address that serves the folder. */
export const LOCAL_PHOTO_PATH = "/local-photos/";

const FILE_NAME_PATTERN = /^[0-9a-f-]{36}\.jpg$/;

/** Returns where a photo is on disk, or null for a name this app did not make, such as "../.env". */
export function findLocalPhotoFile(fileName: string): string | null {
  return FILE_NAME_PATTERN.test(fileName) ? path.join(LOCAL_PHOTO_FOLDER, fileName) : null;
}
