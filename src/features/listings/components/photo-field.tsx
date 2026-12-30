"use client";

import { useState } from "react";
import { TextField } from "@/components/ui/field";
import { removePhotoAction, savePhotoAction } from "../listing-actions";
import { photoDescriptionFieldId, photoFieldId } from "../listing-form";
import { PHOTO_MAX_BYTES } from "../photo-file-limit";
import type { PhotoSlot } from "../photo-slots";
import { shrinkPhoto } from "../shrink-photo";
import { PhotoFrame, rotateFrameColor } from "./photo-frame";

const UNREADABLE = "This browser cannot open that file. Try a JPEG or PNG photo.";
const TOO_LARGE = "That photo is too large, even after shrinking. Try another one.";
const NOT_SENT = "The photo did not upload. Check your connection and choose it again.";

type PhotoFieldProps = {
  listingId: string;
  slot: PhotoSlot;
  url: string | undefined;
  onChange: (url: string | undefined) => void;
  /** The saved description. */
  description: string;
  error?: string;
  descriptionError?: string;
};

/**
 * One place for a photo. A chosen photo is shrunk and saved right away, so it is
 * not lost if the rest of the form has mistakes. Its description is part of the form.
 */
export function PhotoField({
  listingId,
  slot,
  url,
  onChange,
  description,
  error,
  descriptionError,
}: PhotoFieldProps) {
  const [progress, setProgress] = useState("");
  const [problem, setProblem] = useState("");
  // Kept here, so a removed photo's words are not left behind for the next one.
  const [words, setWords] = useState(description);
  const { position, label, required } = slot;
  const id = photoFieldId(position);
  const messageId = `${id}-message`;
  const shownError = problem || (url ? undefined : error);
  const isBusy = progress !== "";

  /** Runs one change at a time and explains a failed request. */
  async function run(progressText: string, change: () => Promise<void>) {
    setProblem("");
    setProgress(progressText);
    try {
      await change();
    } catch {
      setProblem(NOT_SENT);
    } finally {
      setProgress("");
    }
  }

  const upload = (file: File) =>
    run("Uploading", async () => {
      const photo = await shrinkPhoto(file).catch(() => null);
      if (!photo) return setProblem(UNREADABLE);
      if (photo.size > PHOTO_MAX_BYTES) return setProblem(TOO_LARGE);

      const form = new FormData();
      form.set("photo", photo, "photo.jpg");
      const result = await savePhotoAction(listingId, position, form);
      if ("error" in result) setProblem(result.error);
      else onChange(result.url);
    });

  const remove = () =>
    run("Removing", async () => {
      const result = await removePhotoAction(listingId, position);
      if (result.error) setProblem(result.error);
      else {
        setWords("");
        onChange(undefined);
      }
    });

  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div className="relative h-50 has-focus-visible:outline-2 has-focus-visible:outline-offset-9 has-focus-visible:outline-ink">
        <PhotoFrame
          photo={url ? { url, description: "" } : undefined}
          color={rotateFrameColor(position - 1)}
          sizes="(min-width: 36rem) 18rem, 45vw"
        />
        <label
          htmlFor={id}
          className={`absolute inset-0.5 flex flex-col items-center p-1 text-center ${
            url ? "justify-end" : "justify-center"
          }`}
        >
          {!url && (
            <span aria-hidden="true" className="text-subtitle font-light">
              +
            </span>
          )}
          <span className={url ? "bg-paper px-2" : undefined}>{label}</span>
          <span className={url ? "sr-only" : "text-label text-muted"}>
            {required ? "Required" : "Optional"}
          </span>
          {url && <span className="sr-only">Photo added. Choose a file to replace it.</span>}
        </label>
        {/* Covers the frame, so the whole frame can be tapped. It has no name, so the form skips it. */}
        <input
          id={id}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          // Not disabled while busy, because that would lose keyboard focus.
          aria-disabled={isBusy}
          aria-invalid={shownError ? true : undefined}
          aria-describedby={shownError ? messageId : undefined}
          onChange={(event) => {
            const file = event.target.files?.[0];
            // Cleared, so choosing the same file again after a problem still counts.
            event.target.value = "";
            if (file && !isBusy) void upload(file);
          }}
          className="absolute inset-0 size-full cursor-pointer opacity-0"
        />
      </div>
      <p role="status" className="text-small empty:hidden">
        {progress}
      </p>
      {shownError && (
        <p id={messageId} role={problem ? "alert" : undefined} className="text-small text-magenta">
          <span aria-hidden="true">! </span>
          {shownError}
        </p>
      )}
      {url && (
        <>
          <TextField
            id={photoDescriptionFieldId(position)}
            name={photoDescriptionFieldId(position)}
            label={`Describe the photo: ${label}`}
            value={words}
            onChange={(event) => setWords(event.target.value)}
            error={descriptionError}
          />
          <button
            type="button"
            aria-disabled={isBusy}
            onClick={() => {
              if (!isBusy) void remove();
            }}
            className="min-h-11 min-w-11 cursor-pointer self-start text-small underline underline-offset-2 hover:decoration-2"
          >
            Remove<span className="sr-only"> photo: {label}</span>
          </button>
        </>
      )}
    </div>
  );
}
