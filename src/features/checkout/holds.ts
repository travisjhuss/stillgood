import { and, count, eq, exists, gt, lte, max, ne, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { checkouts, holdCooldowns, listings, stores } from "@/db/schema";
import { NO_HOLD, isForSale, isOnHold } from "@/features/listings/listing-availability";
import { isListingId, type Transaction } from "@/features/listings/own-listing";
import { findShippingCents } from "@/features/shipping/shipping-price";
import { COOLDOWN_MINUTES, HOLD_MINUTES, MAX_ACTIVE_HOLDS } from "./hold-rules";

/** The person at the checkout. The key names their browser. Guests have no account. */
export type Buyer = { visitorKey: string; account: { id: string; email: string } | null };

/** Why an item could not be held. "unavailable" means held by someone else, sold or gone. */
export type HoldRefusal = "unavailable" | "wait" | "limit" | "own-item";

const minutes = (amount: number) => sql`make_interval(mins => ${amount})`;
const secondsUntil = (moment: typeof listings.reservedUntil | typeof holdCooldowns.waitUntil) =>
  sql<number>`greatest(0, extract(epoch from ${moment} - now()))::float8`;

/** True for the item while this browser's hold on it is running. */
export const isHeldBy = (visitorKey: string) => and(isOnHold, eq(listings.reservedBy, visitorKey));

/**
 * Holds an item for a buyer, and fixes the price they will pay. Pressing Buy again during the
 * hold changes nothing, so leaving and coming back never restarts the clock.
 *
 * Two buyers can never both get the item: one database update both checks that it is free and
 * takes it, and Postgres runs updates of one row in turn.
 */
export async function startHold(
  buyer: Buyer,
  listingId: string,
): Promise<{ outcome: "held" } | { outcome: "refused"; reason: HoldRefusal }> {
  const refuse = (reason: HoldRefusal) => ({ outcome: "refused", reason }) as const;
  if (!isListingId(listingId)) return refuse("unavailable");
  const { visitorKey, account } = buyer;

  return db.transaction(async (tx) => {
    await lockBuyer(tx, buyer);

    const [current] = await tx
      .select({ id: listings.id })
      .from(listings)
      .where(and(eq(listings.id, listingId), isHeldBy(visitorKey)));
    if (current) return { outcome: "held" };

    if (account && (await ownsListing(tx, account.id, listingId))) return refuse("own-item");
    if (await mustWait(tx, listingId, visitorKey, account?.email)) return refuse("wait");
    if ((await countHolds(tx, buyer)) >= MAX_ACTIVE_HOLDS) return refuse("limit");

    const [held] = await tx
      .update(listings)
      .set({
        status: "reserved",
        reservedBy: visitorKey,
        reservedUntil: sql`now() + ${minutes(HOLD_MINUTES)}`,
        holdExtended: false,
        // A hold is not an edit, so the seller's list keeps its order.
        updatedAt: sql`${listings.updatedAt}`,
      })
      .where(and(eq(listings.id, listingId), isForSale))
      .returning({
        priceCents: listings.priceCents,
        packageWeightOz: listings.packageWeightOz,
        reservedUntil: listings.reservedUntil,
      });
    if (!held) return refuse("unavailable");

    const { priceCents, packageWeightOz } = held;
    const shippingCents = packageWeightOz === null ? null : findShippingCents(packageWeightOz);
    // The forms allow neither, so this only stops an item saved before the weight limit.
    if (priceCents === null || shippingCents === null) {
      await releaseHold(tx, visitorKey, listingId);
      return refuse("unavailable");
    }

    // Saved now and not when the hold ends, because nothing runs at that moment.
    const wait = {
      email: account?.email.toLowerCase() ?? null,
      waitUntil: sql`now() + ${minutes(HOLD_MINUTES + COOLDOWN_MINUTES)}`,
    };
    await tx
      .insert(holdCooldowns)
      .values({ listingId, visitorKey, ...wait })
      .onConflictDoUpdate({
        target: [holdCooldowns.listingId, holdCooldowns.visitorKey],
        set: wait,
      });
    await tx.insert(checkouts).values({
      listingId,
      visitorKey,
      buyerId: account?.id,
      itemPriceCents: priceCents,
      shippingCents,
    });
    return { outcome: "held" };
  });
}

/**
 * Adds the one extension to this buyer's running hold and returns the seconds left. Returns
 * null if the hold has ended, belongs to someone else or was already extended.
 */
export async function extendHold(visitorKey: string, listingId: string): Promise<number | null> {
  if (!isListingId(listingId)) return null;

  return db.transaction(async (tx) => {
    const [extended] = await tx
      .update(listings)
      .set({
        reservedUntil: sql`${listings.reservedUntil} + ${minutes(HOLD_MINUTES)}`,
        holdExtended: true,
        updatedAt: sql`${listings.updatedAt}`,
      })
      .where(
        and(eq(listings.id, listingId), isHeldBy(visitorKey), eq(listings.holdExtended, false)),
      )
      .returning({ secondsLeft: secondsUntil(listings.reservedUntil) });
    if (!extended) return null;

    await tx
      .update(holdCooldowns)
      .set({ waitUntil: sql`${holdCooldowns.waitUntil} + ${minutes(HOLD_MINUTES)}` })
      .where(isWaitOf(listingId, visitorKey));
    return extended.secondsLeft;
  });
}

/** Returns the time left on this buyer's hold, or null if they do not hold the item. */
export async function findOwnHold(visitorKey: string, listingId: string) {
  const [hold] = await db
    .select({
      secondsLeft: secondsUntil(listings.reservedUntil),
      isExtended: listings.holdExtended,
    })
    .from(listings)
    .where(and(eq(listings.id, listingId), isHeldBy(visitorKey)));
  return hold ?? null;
}

/** Returns how long this buyer must wait before holding the item again, or null if they need not. */
export async function findWaitSeconds(
  visitorKey: string,
  email: string | undefined,
  listingId: string,
): Promise<number | null> {
  const [wait] = await db
    .select({ seconds: sql<number | null>`max(${secondsUntil(holdCooldowns.waitUntil)})` })
    .from(holdCooldowns)
    .where(isRunningWait(listingId, visitorKey, email));
  return wait?.seconds ?? null;
}

/**
 * Gives this browser the wait its email already has from another one. Returns false if the
 * email has none. The times are the same, so changing browsers never makes the wait longer.
 */
export async function shareEmailWait(
  tx: Transaction,
  listingId: string,
  visitorKey: string,
  email: string,
): Promise<boolean> {
  const [wait] = await tx
    .select({ waitUntil: max(holdCooldowns.waitUntil) })
    .from(holdCooldowns)
    .where(
      and(
        eq(holdCooldowns.listingId, listingId),
        eq(holdCooldowns.email, email.toLowerCase()),
        ne(holdCooldowns.visitorKey, visitorKey),
        gt(holdCooldowns.waitUntil, sql`now()`),
      ),
    );
  if (!wait?.waitUntil) return false;

  await tx
    .update(holdCooldowns)
    .set({ waitUntil: wait.waitUntil, email: email.toLowerCase() })
    .where(isWaitOf(listingId, visitorKey));
  return true;
}

/** Saves the email with this buyer's wait, so another browser does not get around it. */
export async function addEmailToWait(
  tx: Transaction,
  listingId: string,
  visitorKey: string,
  email: string,
): Promise<void> {
  await tx
    .update(holdCooldowns)
    .set({ email: email.toLowerCase() })
    .where(isWaitOf(listingId, visitorKey));
}

/** Ends this buyer's hold early, so the item is for sale again. */
export async function releaseHold(
  tx: Transaction,
  visitorKey: string,
  listingId: string,
): Promise<void> {
  await tx
    .update(listings)
    .set({ status: "published", ...NO_HOLD, updatedAt: sql`${listings.updatedAt}` })
    .where(
      and(
        eq(listings.id, listingId),
        eq(listings.status, "reserved"),
        eq(listings.reservedBy, visitorKey),
      ),
    );
}

/** Says whether this account's own store sells the item. */
export async function ownsListing(
  tx: Transaction,
  accountId: string,
  listingId: string,
): Promise<boolean> {
  const [owned] = await tx
    .select({ id: listings.id })
    .from(listings)
    .innerJoin(stores, eq(stores.id, listings.storeId))
    .where(and(eq(listings.id, listingId), eq(stores.ownerId, accountId)));
  return owned !== undefined;
}

/** Deletes waits that are over, with the emails in them. */
export async function deleteEndedWaits(): Promise<void> {
  await db.delete(holdCooldowns).where(lte(holdCooldowns.waitUntil, sql`now()`));
}

/**
 * Makes one buyer's requests take turns, so several at the same moment cannot each count the
 * same holds and go over the limit together. The lock lasts until the transaction ends.
 */
async function lockBuyer(tx: Transaction, { visitorKey, account }: Buyer): Promise<void> {
  // Always in the same order, so two requests never wait for each other.
  const names = [`visitor:${visitorKey}`, ...(account ? [`account:${account.id}`] : [])].sort();
  for (const name of names) {
    await tx.execute(sql`select pg_advisory_xact_lock(hashtextextended(${name}, 0))`);
  }
}

/** Counts the holds running in this browser, and in any other where the account is signed in. */
async function countHolds(tx: Transaction, { visitorKey, account }: Buyer): Promise<number> {
  const isTheirs = or(
    eq(listings.reservedBy, visitorKey),
    account
      ? exists(
          tx
            .select({ found: sql`1` })
            .from(checkouts)
            .where(
              and(
                eq(checkouts.listingId, listings.id),
                eq(checkouts.visitorKey, listings.reservedBy),
                eq(checkouts.buyerId, account.id),
                eq(checkouts.status, "open"),
              ),
            ),
        )
      : undefined,
  );
  const [held] = await tx
    .select({ count: count() })
    .from(listings)
    .where(and(isOnHold, isTheirs));
  return held?.count ?? 0;
}

async function mustWait(
  tx: Transaction,
  listingId: string,
  visitorKey: string,
  email: string | undefined,
): Promise<boolean> {
  const [wait] = await tx
    .select({ until: holdCooldowns.waitUntil })
    .from(holdCooldowns)
    .where(isRunningWait(listingId, visitorKey, email))
    .limit(1);
  return wait !== undefined;
}

const isWaitOf = (listingId: string, visitorKey: string) =>
  and(eq(holdCooldowns.listingId, listingId), eq(holdCooldowns.visitorKey, visitorKey));

/** A wait that covers this browser or this email. */
const isRunningWait = (listingId: string, visitorKey: string, email: string | undefined) =>
  and(
    eq(holdCooldowns.listingId, listingId),
    or(
      eq(holdCooldowns.visitorKey, visitorKey),
      email ? eq(holdCooldowns.email, email.toLowerCase()) : undefined,
    ),
    gt(holdCooldowns.waitUntil, sql`now()`),
  );
