import { toListingDetails, type ListingRecord } from "./listing-details";
import {
  CATEGORIES,
  CONDITIONS,
  describeEra,
  measurementsFor,
  type ConditionKey,
} from "./listing-options";
import { findPhotoSlot } from "./photo-slots";

export type ItemPhoto = { url: string; description: string; label: string };

/** Everything the item page shows. */
export type Item = {
  id: string;
  name: string;
  description: string;
  era: string;
  category: string;
  size: string | null;
  condition: string;
  priceCents: number;
  measurements: { label: string; inches: number }[];
  flaws: string;
  materials: string;
  brand: string;
  photos: ItemPhoto[];
  store: { name: string; slug: string };
};

const UNKNOWN = "Unknown";

const describeCondition = (condition: ConditionKey) => `${CONDITIONS[condition]} condition`;

/** Turns a saved listing into what the item page shows, or null if it is not finished. */
export function toItem(record: ListingRecord & { store: Item["store"] }): Item | null {
  const details = toListingDetails(record);
  const { category, era, condition, priceCents } = details;
  if (!category || !era || !condition || priceCents === null) return null;

  const labels = new Map(measurementsFor(category).map(({ name, label }) => [name, label]));
  return {
    id: record.id,
    name: details.name,
    description: details.description,
    era: describeEra(era),
    category: CATEGORIES[category].label,
    size: details.size,
    condition: describeCondition(condition),
    priceCents,
    measurements: details.measurements.map(({ name, inches }) => ({
      label: labels.get(name) ?? name,
      inches,
    })),
    flaws: details.flaws ?? "None",
    materials: details.materials ?? UNKNOWN,
    brand: details.brand ?? UNKNOWN,
    photos: record.photos
      // A photo just added to a published item stays hidden until it is described.
      .filter(({ description }) => description)
      .map(({ imageUrl, description, position }) => ({
        url: imageUrl,
        description,
        label: findPhotoSlot(position)?.label ?? "Photo",
      })),
    store: { name: record.store.name, slug: record.store.slug },
  };
}
