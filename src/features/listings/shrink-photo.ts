const MAX_EDGE_PX = 1600;
const JPEG_QUALITY = 0.82;
/** Shown behind see-through parts, which JPEG cannot store. */
const BACKDROP = "#ffffff";

/**
 * Makes a photo at most 1600px on its longest side and saves it as a JPEG, in the
 * browser, before it is sent. Redrawing it also drops hidden details such as where
 * it was taken. Throws if the browser cannot open the file.
 */
export async function shrinkPhoto(file: File): Promise<Blob> {
  const image = await createImageBitmap(file);
  try {
    const scale = Math.min(1, MAX_EDGE_PX / Math.max(image.width, image.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(image.width * scale));
    canvas.height = Math.max(1, Math.round(image.height * scale));

    const context = canvas.getContext("2d");
    if (!context) throw new Error("This browser cannot draw images.");
    context.fillStyle = BACKDROP;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.imageSmoothingQuality = "high";
    context.drawImage(image, 0, 0, canvas.width, canvas.height);

    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(new Error("The photo could not be saved."))),
        "image/jpeg",
        JPEG_QUALITY,
      );
    });
  } finally {
    image.close();
  }
}
