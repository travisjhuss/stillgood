import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db/client";
import { checkouts, listings, orders, photos, stores } from "@/db/schema";
import { isListingId } from "@/features/listings/own-listing";
import { FRONT_POSITION } from "@/features/listings/photo-slots";
import type { BuyerFormValues } from "./buyer-details";

// Every query here needs the buyer's own browser key, so nobody can read another's checkout.

const CHECKOUT_COLUMNS = {
  id: checkouts.id,
  status: checkouts.status,
  stripeSessionId: checkouts.stripeSessionId,
  itemPriceCents: checkouts.itemPriceCents,
  shippingCents: checkouts.shippingCents,
  email: checkouts.email,
  shipToName: checkouts.shipToName,
  shipToStreet: checkouts.shipToStreet,
  shipToUnit: checkouts.shipToUnit,
  shipToCity: checkouts.shipToCity,
  shipToState: checkouts.shipToState,
  shipToZip: checkouts.shipToZip,
  item: {
    id: listings.id,
    name: listings.name,
    era: listings.era,
    size: listings.size,
    photoUrl: photos.imageUrl,
    storeName: stores.name,
    storeSlug: stores.slug,
  },
};

const selectCheckouts = () =>
  db
    .select(CHECKOUT_COLUMNS)
    .from(checkouts)
    .innerJoin(listings, eq(listings.id, checkouts.listingId))
    .innerJoin(stores, eq(stores.id, listings.storeId))
    .leftJoin(photos, and(eq(photos.listingId, listings.id), eq(photos.position, FRONT_POSITION)));

/** What a checkout's buyer typed so far, as the form's fields. */
export function toBuyerForm(checkout: BuyerCheckout, accountEmail = ""): BuyerFormValues {
  return {
    email: checkout.email ?? accountEmail,
    fullName: checkout.shipToName ?? "",
    street: checkout.shipToStreet ?? "",
    unit: checkout.shipToUnit ?? "",
    city: checkout.shipToCity ?? "",
    state: checkout.shipToState ?? "",
    zip: checkout.shipToZip ?? "",
  };
}

/** Returns this browser's newest checkout of an item, or null. */
export async function findLatestCheckout(visitorKey: string, listingId: string) {
  if (!isListingId(listingId)) return null;
  const [checkout] = await selectCheckouts()
    .where(and(eq(checkouts.listingId, listingId), eq(checkouts.visitorKey, visitorKey)))
    .orderBy(desc(checkouts.createdAt))
    .limit(1);
  return checkout ?? null;
}

export type BuyerCheckout = NonNullable<Awaited<ReturnType<typeof findLatestCheckout>>>;
export type CheckoutItem = BuyerCheckout["item"];

/** Returns this browser's checkout for a Stripe session, or null. */
export async function findCheckoutBySession(visitorKey: string, sessionId: string) {
  const [checkout] = await selectCheckouts().where(
    and(eq(checkouts.stripeSessionId, sessionId), eq(checkouts.visitorKey, visitorKey)),
  );
  return checkout ?? null;
}

/** Returns where the order of a paid checkout can be opened and its email. For its buyer only. */
export async function findOrderOfCheckout(visitorKey: string, checkoutId: string) {
  const [order] = await db
    .select({ accessToken: orders.accessToken, buyerEmail: orders.buyerEmail })
    .from(orders)
    .innerJoin(checkouts, eq(checkouts.paymentId, orders.paymentId))
    .where(and(eq(checkouts.id, checkoutId), eq(checkouts.visitorKey, visitorKey)));
  return order ?? null;
}
