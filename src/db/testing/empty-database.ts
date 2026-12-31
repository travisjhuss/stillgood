import { db } from "@/db/client";
import { checkouts, orders, users } from "@/db/schema";

/**
 * Deletes everything a test may have added. Orders and checkouts go first, because the
 * database refuses to delete an item that someone paid for.
 */
export async function emptyDatabase(): Promise<void> {
  await db.delete(orders);
  await db.delete(checkouts);
  await db.delete(users); // Takes every store and listing with it.
}
