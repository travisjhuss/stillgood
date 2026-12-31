import { formatPrice } from "@/features/listings/price";
import { readAppUrl } from "@/lib/app-url";
import { buildEmail } from "@/lib/email/build-email";
import type { Email } from "@/lib/email/send-email";
import { orderPath } from "../order-paths";

type OrderForEmail = {
  buyerEmail: string;
  itemName: string;
  storeName: string;
  itemPriceCents: number;
  shippingCents: number;
  accessToken: string;
};

/** The receipt, with the private link that opens the order. */
export function orderPlacedEmail(order: OrderForEmail): Email {
  const { itemPriceCents, shippingCents } = order;
  return buildEmail(order.buyerEmail, {
    subject: "Your Stillgood order",
    paragraphs: [
      `You bought ${order.itemName} from ${order.storeName}.`,
      `Item ${formatPrice(itemPriceCents)}, shipping ${formatPrice(shippingCents)}, total ${formatPrice(itemPriceCents + shippingCents)}.`,
      "The seller ships within 3 business days.",
    ],
    link: { label: "View your order", url: `${readAppUrl()}${orderPath(order.accessToken)}` },
    footer:
      "Keep this email. The link is private, and it is how you get back to your order. Stillgood is a demo, so no real money moved.",
  });
}
