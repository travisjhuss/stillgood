import { ERAS, describeEra, isChoice } from "./listing-options";

/** Joins an item's era and size, such as "1970s · M". */
export function describeItem({ era, size }: { era: string | null; size: string | null }): string {
  return [isChoice(ERAS, era) && describeEra(era), size].filter(Boolean).join(" · ");
}
