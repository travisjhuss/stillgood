import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { signInAndReturnPath } from "@/features/accounts/return-path";
import {
  HOLD_REFUSED_PARAM,
  checkoutCompletePath,
  checkoutPath,
} from "@/features/checkout/checkout-paths";
import { toBuyerForm } from "@/features/checkout/checkout-queries";
import {
  findCheckoutView,
  readHoldRefusal,
  type CheckoutView,
} from "@/features/checkout/checkout-view";
import { CheckoutForm } from "@/features/checkout/components/checkout-form";
import {
  HeldByOther,
  HoldEnded,
  HoldFailed,
  MustWait,
  OwnItem,
  SoldItem,
  TooManyHolds,
} from "@/features/checkout/components/item-notices";
import { readBuyer } from "@/features/checkout/current-buyer";
import { ItemSummary } from "@/features/listings/components/item-summary";
import { itemPath } from "@/features/listings/listing-paths";

export const metadata: Metadata = { title: "Checkout", robots: { index: false } };

/** The checkout for the buyer holding an item. Everyone else reads why they cannot buy it. */
export default async function CheckoutPage({
  params,
  searchParams,
}: PageProps<"/checkout/[listingId]">) {
  const { listingId } = await params;
  const buyer = await readBuyer();
  const refusal = readHoldRefusal((await searchParams)[HOLD_REFUSED_PARAM]);
  const view = await findCheckoutView(listingId, buyer, refusal);

  if (view.view === "not-found") notFound();
  if (view.view === "back-to-item") redirect(itemPath(listingId));
  if (view.view === "paid") redirect(checkoutCompletePath(view.sessionId));
  if (view.view !== "form") {
    return (
      <PageMain width="narrow">
        <CheckoutNotice view={view} />
      </PageMain>
    );
  }

  const { checkout, hold, payment } = view;
  const { item } = checkout;
  return (
    <PageMain>
      <PageTitle>Checkout</PageTitle>
      <CheckoutForm
        // A new hold starts a new clock and a new Stripe session.
        key={checkout.id}
        listingId={listingId}
        summary={
          <ItemSummary name={item.name} photoUrl={item.photoUrl}>
            <p className="wrap-anywhere">From {item.storeName}</p>
          </ItemSummary>
        }
        itemPriceCents={checkout.itemPriceCents}
        shippingCents={checkout.shippingCents}
        hold={hold}
        values={toBuyerForm(checkout, buyer?.account?.email)}
        payment={payment}
        signInPath={buyer?.account ? undefined : signInAndReturnPath(checkoutPath(listingId))}
      />
    </PageMain>
  );
}

type NoticeView = Exclude<
  CheckoutView,
  { view: "not-found" } | { view: "back-to-item" } | { view: "paid" } | { view: "form" }
>;

function CheckoutNotice({ view }: { view: NoticeView }) {
  switch (view.view) {
    case "sold":
      return <SoldItem item={view.item} />;
    case "held-by-other":
      return <HeldByOther item={view.item} />;
    case "too-many-holds":
      return <TooManyHolds item={view.item} />;
    case "own-item":
      return <OwnItem item={view.item} />;
    case "hold-failed":
      return <HoldFailed item={view.item} />;
    case "must-wait":
      return <MustWait item={view.item} seconds={view.waitSeconds} />;
    case "hold-ended":
      return (
        <HoldEnded item={view.item} checkout={view.checkout} waitSeconds={view.waitSeconds} />
      );
  }
}
