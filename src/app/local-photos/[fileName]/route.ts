import { readFile } from "node:fs/promises";
import { findLocalPhotoFile } from "@/lib/photo-storage/local-photo-folder";
import { readPhotoStorageConfig } from "@/lib/photo-storage/photo-storage-config";

/** Serves photos from the local folder during development and tests. Not found when Blob is used. */
export async function GET(_request: Request, { params }: RouteContext<"/local-photos/[fileName]">) {
  const file = findLocalPhotoFile((await params).fileName);
  if (!file || readPhotoStorageConfig().method !== "folder") return notFound();

  try {
    return new Response(await readFile(file), { headers: { "Content-Type": "image/jpeg" } });
  } catch {
    return notFound();
  }
}

const notFound = () => new Response("Not found", { status: 404 });
