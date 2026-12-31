import { eq } from "drizzle-orm";
import { db } from "@/db/client";
import { listings, orders, stores } from "@/db/schema";
import { canReceiveEmail, sendEmail } from "@/lib/email/send-email";
import { orderPlacedEmail } from "./emails/order-emails";

/**
 * Emails the receipt for the order made by this payment. Never throws, because the order is
 * already saved and the confirmation page shows the same link.
 */
export async function sendOrderPlacedEmail(paymentId: string | null): Promise<void> {
  if (!paymentId) return;
  const [order] = await db
    .select({
      buyerEmail: orders.buyerEmail,
      itemPriceCents: orders.itemPriceCents,
      shippingCents: orders.shippingCents,
      accessToken: orders.accessToken,
      itemName: listings.name,
      storeName: stores.name,
    })
    .from(orders)
    .innerJoin(listings, eq(listings.id, orders.listingId))
    .innerJoin(stores, eq(stores.id, listings.storeId))
    .where(eq(orders.paymentId, paymentId));
  // Without a domain, only one inbox can get email.
  if (!order || !canReceiveEmail(order.buyerEmail)) return;

  try {
    await sendEmail(orderPlacedEmail(order));
  } catch (error) {
    console.error("The receipt was not sent.", error);
  }
}
