const OUNCES_PER_POUND = 16;

/** Turns pounds into whole ounces, the unit carriers price by. Never less than 1. */
export function poundsToOunces(pounds: number): number {
  return Math.max(1, Math.round(pounds * OUNCES_PER_POUND));
}

/** Shows ounces as pounds for the form, with at most two decimals. */
export function toPoundsText(ounces: number): string {
  return String(Number((ounces / OUNCES_PER_POUND).toFixed(2)));
}
