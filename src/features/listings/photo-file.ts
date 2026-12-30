/** The largest photo the server takes. Shrunk photos are usually well under 1 MB. */
export const PHOTO_MAX_BYTES = 3_500_000;

/** Every JPEG starts with these bytes. A file's name and type can be faked, these are harder to. */
const JPEG_SIGNATURE = [0xff, 0xd8, 0xff];

/** Returns a sent photo's bytes, or null if it is not a JPEG of a sensible size. */
export async function readPhotoFile(file: FormDataEntryValue | null): Promise<Buffer | null> {
  if (!(file instanceof File) || file.size > PHOTO_MAX_BYTES) return null;
  const bytes = Buffer.from(await file.arrayBuffer());
  return JPEG_SIGNATURE.every((byte, index) => bytes[index] === byte) ? bytes : null;
}
