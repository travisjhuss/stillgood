// The hold rules, in one place. The database's clock decides every one of them.

/** How long a hold lasts, and how much its one extension adds. */
export const HOLD_MINUTES = 10;
/** The wait before the same buyer can hold the same item again, counted from the hold's end. */
export const COOLDOWN_MINUTES = 30;
/** How many items one buyer can hold at the same time. */
export const MAX_ACTIVE_HOLDS = 3;
/** When the checkout page warns that time is running out. */
export const WARNING_SECONDS = 2 * 60;

const SECONDS_PER_MINUTE = 60;

/** Shows seconds as "9:42". */
export function formatTimeLeft(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds));
  const rest = String(seconds % SECONDS_PER_MINUTE).padStart(2, "0");
  return `${Math.floor(seconds / SECONDS_PER_MINUTE)}:${rest}`;
}

/** Shows a wait as "28 minutes", rounded up so nobody comes back too early. */
export function formatWait(totalSeconds: number): string {
  const minutes = Math.max(1, Math.ceil(totalSeconds / SECONDS_PER_MINUTE));
  return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}
