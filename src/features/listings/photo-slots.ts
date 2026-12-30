import type { photoType } from "@/db/schema";

export type PhotoType = (typeof photoType.enumValues)[number];

export type PhotoSlot = {
  /** The photo's place on the form and on the item page, from 1. */
  position: number;
  type: PhotoType;
  label: string;
  required: boolean;
};

export const FRONT_POSITION = 1;

/** The photos a listing can have. The database allows one photo in each place. */
export const PHOTO_SLOTS: readonly PhotoSlot[] = [
  { position: FRONT_POSITION, type: "front", label: "Front", required: true },
  { position: 2, type: "back", label: "Back", required: true },
  { position: 3, type: "tag", label: "Tag", required: false },
  { position: 4, type: "flaw", label: "Flaws", required: false },
  { position: 5, type: "angle", label: "Extra angle 1", required: false },
  { position: 6, type: "angle", label: "Extra angle 2", required: false },
  { position: 7, type: "angle", label: "Extra angle 3", required: false },
  { position: 8, type: "angle", label: "Extra angle 4", required: false },
];

/** Finds a place by its number, or undefined if there is no such place. */
export function findPhotoSlot(position: number): PhotoSlot | undefined {
  return PHOTO_SLOTS.find((slot) => slot.position === position);
}
