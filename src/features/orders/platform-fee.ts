/** Stillgood's share of the item's price, in percent. Version 1 takes nothing. */
const PLATFORM_FEE_PERCENT = 0;

/** Returns the fee in whole cents. Shipping is never part of it. */
export function calculateFeeCents(itemPriceCents: number, percent = PLATFORM_FEE_PERCENT): number {
  return Math.round((itemPriceCents * percent) / 100);
}
