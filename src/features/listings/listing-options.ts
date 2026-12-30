export type MeasurementField = {
  name: string;
  label: string;
  /** Left out for pieces that may not have one, such as a sleeve on a vest. */
  optional?: true;
};

type Category = { label: string; measurements: readonly MeasurementField[] };

const TOP_MEASUREMENTS: readonly MeasurementField[] = [
  { name: "pit-to-pit", label: "Pit to pit" },
  { name: "shoulders", label: "Shoulders" },
  { name: "sleeve", label: "Sleeve", optional: true },
  { name: "length", label: "Length" },
];

/** What sellers can list, in the order the shop shows it, with the measurements each one needs. */
export const CATEGORIES = {
  outerwear: { label: "Outerwear", measurements: TOP_MEASUREMENTS },
  tops: { label: "Tops", measurements: TOP_MEASUREMENTS },
  denim: {
    label: "Denim",
    measurements: [
      { name: "waist", label: "Waist" },
      { name: "rise", label: "Rise" },
      { name: "inseam", label: "Inseam" },
      { name: "leg-opening", label: "Leg opening", optional: true },
    ],
  },
  bottoms: {
    label: "Bottoms",
    measurements: [
      { name: "waist", label: "Waist" },
      { name: "hips", label: "Hips", optional: true },
      { name: "length", label: "Length" },
      { name: "inseam", label: "Inseam", optional: true },
    ],
  },
  dresses: {
    label: "Dresses",
    measurements: [
      { name: "pit-to-pit", label: "Pit to pit" },
      { name: "waist", label: "Waist" },
      { name: "sleeve", label: "Sleeve", optional: true },
      { name: "length", label: "Length" },
    ],
  },
  shoes: {
    label: "Shoes",
    measurements: [
      { name: "insole", label: "Insole length" },
      { name: "sole-width", label: "Sole width", optional: true },
      { name: "heel", label: "Heel height", optional: true },
    ],
  },
  accessories: {
    label: "Accessories",
    measurements: [
      { name: "length", label: "Length", optional: true },
      { name: "width", label: "Width", optional: true },
    ],
  },
} as const satisfies Record<string, Category>;

export type CategoryKey = keyof typeof CATEGORIES;

export const ERAS = {
  "1920s": "1920s",
  "1930s": "1930s",
  "1940s": "1940s",
  "1950s": "1950s",
  "1960s": "1960s",
  "1970s": "1970s",
  "1980s": "1980s",
  "1990s": "1990s",
  "2000s": "2000s",
  unsure: "Unsure",
} as const;

export type EraKey = keyof typeof ERAS;

export const CONDITIONS = { excellent: "Excellent", good: "Good", fair: "Fair" } as const;

export type ConditionKey = keyof typeof CONDITIONS;

/** Says whether text is one of the choices. Own keys only, so "constructor" is not a choice. */
export function isChoice<Choices extends object>(
  choices: Choices,
  key: string | null | undefined,
): key is Extract<keyof Choices, string> {
  return typeof key === "string" && Object.hasOwn(choices, key);
}

/** Returns the measurements a category asks for, or none when no category is chosen. */
export function measurementsFor(category: string | null | undefined): readonly MeasurementField[] {
  return isChoice(CATEGORIES, category) ? CATEGORIES[category].measurements : [];
}

/** Names an era on an item, such as "1970s" or "Era unsure". */
export function describeEra(era: EraKey): string {
  return era === "unsure" ? "Era unsure" : ERAS[era];
}
