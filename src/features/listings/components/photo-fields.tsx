"use client";

import { useState } from "react";
import { findFieldError, type FieldError } from "@/components/ui/field-errors";
import { photoDescriptionFieldId, photoFieldId } from "../listing-form";
import { PHOTO_SLOTS } from "../photo-slots";
import { PhotoField } from "./photo-field";

type PhotoFieldsProps = {
  listingId: string;
  /** Saved photo addresses by position. */
  savedUrls: Record<number, string>;
  descriptions: Record<number, string>;
  errors: FieldError[];
};

/** The photo section. Extra angles appear one at a time, so the form stays short. */
export function PhotoFields({ listingId, savedUrls, descriptions, errors }: PhotoFieldsProps) {
  const [urls, setUrls] = useState<Record<number, string | undefined>>(savedUrls);
  const nextAngle = PHOTO_SLOTS.find(({ type, position }) => type === "angle" && !urls[position]);
  const shownSlots = PHOTO_SLOTS.filter(
    (slot) => slot.type !== "angle" || urls[slot.position] || slot === nextAngle,
  );

  return (
    <div className="grid grid-cols-2 gap-x-5 gap-y-7 pr-1.5">
      {shownSlots.map((slot) => (
        <PhotoField
          key={slot.position}
          listingId={listingId}
          slot={slot}
          url={urls[slot.position]}
          onChange={(url) => setUrls((current) => ({ ...current, [slot.position]: url }))}
          description={descriptions[slot.position] ?? ""}
          error={findFieldError(errors, photoFieldId(slot.position))}
          descriptionError={findFieldError(errors, photoDescriptionFieldId(slot.position))}
        />
      ))}
    </div>
  );
}
