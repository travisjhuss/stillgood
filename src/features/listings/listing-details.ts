import type { listings, measurements, photos } from "@/db/schema";
import { CATEGORIES, CONDITIONS, ERAS, isChoice, measurementsFor } from "./listing-options";
import type { ListingDetails } from "./listing-rules";

/** A listing as saved, with its photos and measurements. */
export type ListingRecord = Omit<typeof listings.$inferSelect, "search" | "reservedBy"> & {
  photos: (typeof photos.$inferSelect)[];
  measurements: (typeof measurements.$inferSelect)[];
};

/** Turns a saved listing into the details the form and the publishing rules use. */
export function toListingDetails(record: ListingRecord): ListingDetails {
  const { category, era, condition } = record;
  return {
    name: record.name,
    description: record.description,
    category: isChoice(CATEGORIES, category) ? category : null,
    era: isChoice(ERAS, era) ? era : null,
    size: record.size,
    brand: record.brand,
    brandUnknown: record.brandUnknown,
    materials: record.materials,
    materialsUnknown: record.materialsUnknown,
    condition: isChoice(CONDITIONS, condition) ? condition : null,
    flaws: record.flaws,
    noFlaws: record.noFlaws,
    priceCents: record.priceCents,
    packageWeightOz: record.packageWeightOz,
    // In the order the category lists them. The database keeps no order.
    measurements: measurementsFor(category).flatMap(({ name }) => {
      const saved = record.measurements.find((measurement) => measurement.name === name);
      return saved ? [{ name, inches: saved.inches }] : [];
    }),
    photoDescriptions: record.photos.map(({ position, description }) => ({ position, description })),
  };
}
