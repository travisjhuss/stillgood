import type { ListingDetails } from "./listing-rules";
import { CATEGORIES } from "./listing-options";
import { toPoundsText } from "./package-weight";
import { PHOTO_SLOTS } from "./photo-slots";
import { toPriceText } from "./price";

const TEXT_FIELDS = [
  "name",
  "description",
  "category",
  "era",
  "size",
  "brand",
  "brandUnknown",
  "materials",
  "materialsUnknown",
  "condition",
  "flaws",
  "noFlaws",
  "price",
  "weight",
] as const;

type TextField = (typeof TEXT_FIELDS)[number];

/** What each field holds, exactly as typed. A ticked box holds "on". */
export type ListingFormValues = Record<TextField, string> & {
  /** By measurement name. */
  measurements: Record<string, string>;
  /** By photo position. */
  photoDescriptions: Record<number, string>;
};

/** The value a browser sends for a ticked box. */
export const TICKED = "on";

/** The id and form name of a measurement field. */
export const measurementFieldId = (name: string) => `measurement-${name}`;
/** The id of a photo's file picker. */
export const photoFieldId = (position: number) => `photo-${position}`;
/** The id and form name of a photo's description. */
export const photoDescriptionFieldId = (position: number) => `photo-description-${position}`;

const MEASUREMENT_NAMES = [
  ...new Set(
    Object.values(CATEGORIES).flatMap((category) => category.measurements.map(({ name }) => name)),
  ),
];

/** Every field in the order the form shows it, so mistakes are listed from top to bottom. */
export const FIELD_ORDER: readonly string[] = [
  ...PHOTO_SLOTS.flatMap(({ position }) => [
    photoFieldId(position),
    photoDescriptionFieldId(position),
  ]),
  "name",
  "description",
  "category",
  "era",
  "size",
  "brand",
  "materials",
  ...MEASUREMENT_NAMES.map(measurementFieldId),
  "condition",
  "flaws",
  "price",
  "weight",
];

/** Reads the listing fields from a sent form and ignores anything else in it. */
export function readListingForm(form: FormData): ListingFormValues {
  const readField = (name: string) => {
    const value = form.get(name);
    return typeof value === "string" ? value : "";
  };
  const fields = Object.fromEntries(TEXT_FIELDS.map((name) => [name, readField(name)]));
  return {
    ...(fields as Record<TextField, string>),
    measurements: Object.fromEntries(
      MEASUREMENT_NAMES.map((name) => [name, readField(measurementFieldId(name))]),
    ),
    photoDescriptions: Object.fromEntries(
      PHOTO_SLOTS.map(({ position }) => [position, readField(photoDescriptionFieldId(position))]),
    ),
  };
}

/** Turns a saved listing back into form text. */
export function toFormValues(details: ListingDetails): ListingFormValues {
  const tick = (isTicked: boolean) => (isTicked ? TICKED : "");
  return {
    name: details.name,
    description: details.description,
    category: details.category ?? "",
    era: details.era ?? "",
    size: details.size ?? "",
    brand: details.brand ?? "",
    brandUnknown: tick(details.brandUnknown),
    materials: details.materials ?? "",
    materialsUnknown: tick(details.materialsUnknown),
    condition: details.condition ?? "",
    flaws: details.flaws ?? "",
    noFlaws: tick(details.noFlaws),
    price: details.priceCents === null ? "" : toPriceText(details.priceCents),
    weight: details.packageWeightOz === null ? "" : toPoundsText(details.packageWeightOz),
    measurements: Object.fromEntries(
      details.measurements.map(({ name, inches }) => [name, String(inches)]),
    ),
    photoDescriptions: Object.fromEntries(
      details.photoDescriptions.map(({ position, description }) => [position, description]),
    ),
  };
}
