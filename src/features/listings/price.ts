const CENTS_PER_DOLLAR = 100;
const PRICE_PATTERN = /^\$?(\d{1,3}(?:,\d{3})+|\d{1,7})(?:\.(\d{1,2}))?$/;

/**
 * Turns "$1,250.5" into 125050 cents, or null if it is not a price. Works on the
 * digits, because multiplying a decimal such as 19.99 can be off by a cent.
 */
export function parsePriceCents(text: string): number | null {
  const match = PRICE_PATTERN.exec(text.trim());
  if (!match) return null;
  const [, dollars = "", cents = ""] = match;
  return Number(dollars.replaceAll(",", "")) * CENTS_PER_DOLLAR + Number(cents.padEnd(2, "0"));
}

/** Shows cents as plain text for a form field, such as "85" or "85.50". */
export function toPriceText(cents: number): string {
  const dollars = Math.floor(cents / CENTS_PER_DOLLAR);
  const rest = cents % CENTS_PER_DOLLAR;
  return rest === 0 ? String(dollars) : `${dollars}.${String(rest).padStart(2, "0")}`;
}

/** Shows cents as a price that always has two decimals, such as "$85.00", for totals. */
export function formatExactPrice(cents: number): string {
  const price = formatPrice(cents);
  return price.includes(".") ? price : `${price}.00`;
}

/** Shows cents as a price, such as "$85" or "$1,250.50". */
export function formatPrice(cents: number): string {
  const [dollars = "", rest] = toPriceText(cents).split(".");
  const grouped = Number(dollars).toLocaleString("en-US");
  return rest ? `$${grouped}.${rest}` : `$${grouped}`;
}
