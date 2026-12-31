import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { PageTitle } from "@/components/ui/page-title";
import { ItemSummary } from "@/features/listings/components/item-summary";
import { itemPath } from "@/features/listings/listing-paths";
import { formatExactPrice, formatPrice } from "@/features/listings/price";
import type { Item } from "@/features/listings/item";
import { publicStorePath } from "@/features/stores/store-paths";
import type { BuyerCheckout } from "../checkout-queries";
import { HOLD_MINUTES, MAX_ACTIVE_HOLDS, formatWait } from "../hold-rules";

const SHOP_PATH = "/";

/** What buyers read while someone else holds an item. */
export const HELD_BY_OTHER = {
  title: "Someone is checking out with this.",
  text: `Their hold lasts ${2 * HOLD_MINUTES} minutes at most. If they do not pay, it is yours to buy.`,
};

type NoticePageProps = {
  heading: string;
  item: Item;
  /** Shown under the item's name. The price and store unless set. */
  details?: ReactNode;
  children?: ReactNode;
};

/** The layout of every page that says why an item cannot be bought right now. */
function NoticePage({ heading, item, details, children }: NoticePageProps) {
  return (
    <>
      <PageTitle>{heading}</PageTitle>
      <ItemSummary name={item.name} photoUrl={item.photos[0]?.url ?? null}>
        {details ?? (
          <p className="wrap-anywhere">
            {formatPrice(item.priceCents)} · from {item.store.name}
          </p>
        )}
      </ItemSummary>
      {children}
    </>
  );
}

function BackToShopping({ isMain = false }: { isMain?: boolean }) {
  return (
    <ButtonLink variant={isMain ? "solid" : "outline"} href={SHOP_PATH}>
      Back to shopping
    </ButtonLink>
  );
}

/** Someone else is checking out with the item. */
export function HeldByOther({ item }: { item: Item }) {
  return (
    <NoticePage heading="Hang on" item={item}>
      <Message variant="notice" title={HELD_BY_OTHER.title}>
        <p>{HELD_BY_OTHER.text}</p>
      </Message>
      <ButtonLink href={itemPath(item.id)}>Check again</ButtonLink>
      <BackToShopping />
    </NoticePage>
  );
}

/** The item was sold. Also the item's public page from then on. */
export function SoldItem({ item }: { item: Item }) {
  return (
    <NoticePage heading="Sold" item={item} details={<p>Found a new home.</p>}>
      <p className="text-small text-muted">
        Each piece is one of a kind, so this one is gone.
      </p>
      <ButtonLink href={publicStorePath(item.store.slug)}>More from this store</ButtonLink>
      <BackToShopping />
    </NoticePage>
  );
}

type HoldEndedProps = {
  item: Item;
  checkout: BuyerCheckout;
  /** How long until they can hold it again. */
  waitSeconds: number;
};

/** This buyer's own hold just ran out. */
export function HoldEnded({ item, checkout, waitSeconds }: HoldEndedProps) {
  // Only Stripe can say that no payment slipped in, and "closed" means that it did.
  const isClosed = checkout.status === "closed";
  return (
    <NoticePage
      heading="Hold ended"
      item={item}
      details={
        <>
          <p className="wrap-anywhere">From {item.store.name}</p>
          <p>{formatExactPrice(checkout.itemPriceCents + checkout.shippingCents)} with shipping</p>
        </>
      }
    >
      <Message variant="notice" title="Your hold ran out.">
        <p>
          {isClosed
            ? "You have not been charged."
            : "If a payment still goes through and the item is gone, you get it all back."}{" "}
          Others can buy it now. You can hold it again in {formatWait(waitSeconds)}.
        </p>
      </Message>
      <BackToShopping isMain />
    </NoticePage>
  );
}

/** This buyer has to wait before holding the item again. */
export function MustWait({ item, seconds }: { item: Item; seconds: number }) {
  return (
    <NoticePage heading="Not yet" item={item}>
      <Message
        variant="notice"
        title={`You can hold this again in ${formatWait(seconds)}.`}
      >
        <p>Your last hold ran out. Others can still buy it.</p>
      </Message>
      <BackToShopping isMain />
    </NoticePage>
  );
}

/** This buyer already holds as many items as they may. */
export function TooManyHolds({ item }: { item: Item }) {
  return (
    <NoticePage heading="Not yet" item={item}>
      <Message variant="notice" title={`You are holding ${MAX_ACTIVE_HOLDS} items already.`}>
        <p>Finish one of those checkouts, or wait until a hold ends. Then you can hold this one.</p>
      </Message>
      <ButtonLink href={itemPath(item.id)}>Back to item</ButtonLink>
      <BackToShopping />
    </NoticePage>
  );
}

/** Sellers cannot buy from their own store. */
export function OwnItem({ item }: { item: Item }) {
  return (
    <NoticePage heading="This one is yours" item={item}>
      <Message variant="notice" title="You cannot buy from your own store.">
        <p>Buyers can still find it and buy it.</p>
      </Message>
      <BackToShopping isMain />
    </NoticePage>
  );
}

/** The item could not be held for a reason that has passed or that a buyer cannot change. */
export function HoldFailed({ item }: { item: Item }) {
  return (
    <NoticePage heading="Hang on" item={item}>
      <Message variant="notice" title="We could not hold this for you.">
        <p>Someone else may have been a moment faster. You have not been charged.</p>
      </Message>
      <ButtonLink href={itemPath(item.id)}>Check again</ButtonLink>
      <BackToShopping />
    </NoticePage>
  );
}
