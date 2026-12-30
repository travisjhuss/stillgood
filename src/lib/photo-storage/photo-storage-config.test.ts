import { expect, it } from "vitest";
import { findLocalPhotoFile } from "./local-photo-folder";
import { readPhotoStorageConfig } from "./photo-storage-config";

const HOST = "abc123.public.blob.vercel-storage.com";

it("finds the store from Vercel's setting or from a token", () => {
  expect(readPhotoStorageConfig({ BLOB_STORE_ID: "store_AbC123" })).toEqual({
    method: "blob",
    host: HOST,
  });
  expect(readPhotoStorageConfig({ BLOB_READ_WRITE_TOKEN: "vercel_blob_rw_AbC123_x" })).toEqual({
    method: "blob",
    host: HOST,
  });
});

it("uses a local folder on a computer, but never on Vercel", () => {
  expect(readPhotoStorageConfig({})).toEqual({ method: "folder" });
  expect(() => readPhotoStorageConfig({ VERCEL: "1" })).toThrow("No Vercel Blob store");
});

it("does not repeat a wrong token in the error", () => {
  const read = () => readPhotoStorageConfig({ BLOB_READ_WRITE_TOKEN: "my-secret" });
  expect(read).toThrow("not a Blob token");
  expect(read).not.toThrow("my-secret");
});

it("only opens photo files it named itself", () => {
  const name = "0b0e1c9e-5a43-4a51-9f0e-3f1c2d4b5a69.jpg";
  expect(findLocalPhotoFile(name)).toBe(`.photos/${name}`);
  for (const other of ["../.env.local", "..%2F.env.local", "photo.jpg", ""]) {
    expect(findLocalPhotoFile(other)).toBeNull();
  }
});
