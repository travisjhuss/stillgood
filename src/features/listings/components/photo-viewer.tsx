"use client";

import { useState } from "react";
import type { ItemPhoto } from "../item";
import { PhotoFrame } from "./photo-frame";

/**
 * Shows one large photo with a button for each. The buttons are diamonds under the
 * photo on a phone, and labels beside it on a desktop.
 */
export function PhotoViewer({ photos }: { photos: ItemPhoto[] }) {
  const [shown, setShown] = useState(0);
  const photo = photos[shown] ?? photos[0];
  if (!photo) return null;

  return (
    <div className="flex min-w-0 flex-col gap-2 md:flex-row-reverse md:gap-5">
      <div className="h-110 max-h-[80vh] min-w-0 flex-1 pr-1.5 md:h-215 md:max-h-none md:flex-1">
        <PhotoFrame
          photo={photo}
          color="magenta"
          sizes="(min-width: 48rem) 50vw, 100vw"
          showWhole
          isMain
        />
      </div>
      {photos.length > 1 && (
        <div
          role="group"
          aria-label="Photos"
          className="flex flex-wrap justify-center md:flex-col md:flex-nowrap md:justify-start md:gap-3"
        >
          {photos.map(({ url, label }, index) => {
            const isShown = photos[index] === photo;
            return (
              <button
                key={url}
                type="button"
                aria-label={`${label} photo`}
                aria-pressed={isShown}
                onClick={() => setShown(index)}
                className={`flex size-11 cursor-pointer items-center justify-center text-label md:size-16 md:border-ink md:bg-mist md:p-1 ${
                  isShown ? "md:border-3" : "md:border"
                }`}
              >
                <span
                  className={`size-2 rotate-45 border border-ink md:hidden ${
                    isShown ? "bg-ink" : "bg-paper"
                  }`}
                />
                <span className="hidden md:inline">{label}</span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
