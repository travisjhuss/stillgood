const WEEK_MS = 7 * 24 * 60 * 60 * 1000;
/** A Monday, so the store changes at the start of a week (UTC). */
const FIRST_MONDAY_MS = Date.UTC(2026, 0, 5);

/**
 * Picks a store by counting weeks, so every store gets a turn without a
 * scheduled job or anything to save. Pass the stores in an order that does not
 * change. If a store joins or leaves the list, the pick can change midweek.
 */
export function pickStoreOfTheWeek<Store>(stores: readonly Store[], now: Date): Store | undefined {
  if (stores.length === 0) return undefined;
  const week = Math.floor((now.getTime() - FIRST_MONDAY_MS) / WEEK_MS);
  // Added and divided again, because the remainder of a week before the first one is negative.
  return stores[((week % stores.length) + stores.length) % stores.length];
}
