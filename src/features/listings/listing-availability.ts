import { and, eq, gt, or, sql } from "drizzle-orm";
import { listings } from "@/db/schema";

// Nothing runs when a hold ends, because the free hosting plan only runs jobs once a day.
// So every query decides with these conditions, on the database's clock, whether an item is free.

/** True while a buyer's hold on the item is running. */
export const isOnHold = and(
  eq(listings.status, "reserved"),
  gt(listings.reservedUntil, sql`now()`),
);

/** True if anyone may buy the item now: published, or reserved by a hold that has ended. */
export const isForSale = or(
  eq(listings.status, "published"),
  and(eq(listings.status, "reserved"), sql`${listings.reservedUntil} <= now()`),
);

/** The listing's status, reading an ended hold as published. */
export const currentStatus = sql<
  (typeof listings.$inferSelect)["status"]
>`case when ${listings.status} = 'reserved' and ${listings.reservedUntil} <= now() then 'published' else ${listings.status} end`;

/** The values that take a hold off a listing. Set a new status with them. */
export const NO_HOLD = { reservedUntil: null, reservedBy: null, holdExtended: false } as const;
