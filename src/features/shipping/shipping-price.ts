const OUNCES_PER_POUND = 16;

/** The heaviest package Stillgood ships. Flat prices stop making sense above it. */
export const MAX_PACKAGE_POUNDS = 20;

/**
 * What the buyer pays, by the weight a package may reach. Close to the US Postal Service's
 * Ground Advantage commercial prices of October 4, 2026 for a middle distance (zone 5).
 * Milestone 6 buys real labels, so compare these with what they cost then.
 */
export const SHIPPING_PRICES = [
  { maxPounds: 1, cents: 950 },
  { maxPounds: 2, cents: 1100 },
  { maxPounds: 5, cents: 1500 },
  { maxPounds: 10, cents: 1800 },
  { maxPounds: MAX_PACKAGE_POUNDS, cents: 2700 },
] as const;

/** Returns the shipping price in cents, or null if the package is too heavy to ship. */
export function findShippingCents(packageWeightOz: number): number | null {
  const range = SHIPPING_PRICES.find(
    ({ maxPounds }) => packageWeightOz <= maxPounds * OUNCES_PER_POUND,
  );
  return range?.cents ?? null;
}
