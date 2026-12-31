import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { SubmitButton } from "@/components/ui/submit-button";
import type { Availability } from "@/features/listings/shop-queries";
import { buyNowAction } from "../checkout-actions";
import { checkoutPath } from "../checkout-paths";
import { HELD_BY_OTHER } from "./item-notices";

type BuyPanelProps = { listingId: string; availability: Exclude<Availability, "sold"> };

/** The Buy button on the item page, or why the item cannot be bought right now. */
export function BuyPanel({ listingId, availability }: BuyPanelProps) {
  if (availability === "held") {
    return (
      <Message variant="notice" title={HELD_BY_OTHER.title}>
        <p>{HELD_BY_OTHER.text}</p>
      </Message>
    );
  }
  if (availability === "held-by-you") {
    return <ButtonLink href={checkoutPath(listingId)}>Continue checkout</ButtonLink>;
  }
  return (
    // A form and not a link, so opening or preloading an address can never hold an item.
    <form action={buyNowAction.bind(null, listingId)}>
      <SubmitButton pendingLabel="Holding it for you">Buy now</SubmitButton>
    </form>
  );
}
