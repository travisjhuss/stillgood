import { ButtonLink } from "@/components/ui/button";
import { CopyLink } from "@/components/ui/copy-link";
import { Message } from "@/components/ui/message";
import { PageTitle } from "@/components/ui/page-title";
import { SectionHeading } from "@/components/ui/section-heading";
import { ItemSummary } from "@/features/listings/components/item-summary";
import { formatExactPrice } from "@/features/listings/price";
import { checkoutCompletePath } from "../checkout-paths";
import type { BuyerCheckout } from "../checkout-queries";

const SHOP_PATH = "/";

function PaidItem({ checkout }: { checkout: BuyerCheckout }) {
  const { item, itemPriceCents, shippingCents } = checkout;
  return (
    <ItemSummary name={item.name} photoUrl={item.photoUrl}>
      <p className="wrap-anywhere">From {item.storeName}</p>
      <p>{formatExactPrice(itemPriceCents + shippingCents)} with shipping</p>
    </ItemSummary>
  );
}

type OrderPlacedProps = {
  checkout: BuyerCheckout;
  orderPath: string;
  /** The same address with the site's name, to keep or send to another device. */
  orderUrl: string;
  /** Where the receipt goes, or null if this demo cannot email the buyer. */
  receiptEmail: string | null;
};

/** The buyer got the item. Shows the private order link, because not everyone gets the email. */
export function OrderPlaced({ checkout, orderPath, orderUrl, receiptEmail }: OrderPlacedProps) {
  return (
    <>
      <PageTitle>It’s yours</PageTitle>
      <Message variant="notice" title="Order placed.">
        <p className="wrap-anywhere">
          {receiptEmail
            ? `A receipt is on its way to ${receiptEmail}.`
            : "This demo cannot email you, so save your order link below."}
        </p>
      </Message>
      <PaidItem checkout={checkout} />
      <section className="flex flex-col gap-4.5">
        <SectionHeading numeral="I">Your order link</SectionHeading>
        <CopyLink
          id="orderLink"
          label="Private link"
          url={orderUrl}
          hint="Keep it. It is how you get back to this order, and anyone who has it can open it."
        />
        <ButtonLink href={orderPath}>View order</ButtonLink>
      </section>
      <section className="flex flex-col gap-4.5">
        <SectionHeading numeral="II">What happens next</SectionHeading>
        <ol className="list-decimal pl-5 leading-relaxed">
          <li>The seller ships within 3 business days.</li>
          <li>Tracking shows on your order page.</li>
          <li>After delivery you have 3 days to report a problem.</li>
        </ol>
      </section>
    </>
  );
}

/** The payment came too late, so the money went back. */
export function PaymentRefunded({ checkout }: { checkout: BuyerCheckout }) {
  return (
    <>
      <PageTitle>Refunded</PageTitle>
      <Message variant="notice" title="Your payment came too late.">
        <p>
          Your hold had ended and the item was no longer free. We sent all of your money back. Banks
          can take 5 to 10 days to show it.
        </p>
      </Message>
      <PaidItem checkout={checkout} />
      <ButtonLink href={SHOP_PATH}>Back to shopping</ButtonLink>
    </>
  );
}

/** The payment came too late and the refund has not gone through yet. */
export function RefundDue({ checkout }: { checkout: BuyerCheckout }) {
  return (
    <>
      <PageTitle>Refund on its way</PageTitle>
      <Message variant="notice" title="Your payment came too late.">
        <p>
          Your hold had ended and the item was no longer free. The refund has not gone through yet.
          We keep trying until it does, and you do not have to do anything.
        </p>
      </Message>
      <PaidItem checkout={checkout} />
      <ButtonLink href={SHOP_PATH}>Back to shopping</ButtonLink>
    </>
  );
}

type ConfirmingPaymentProps = { checkout: BuyerCheckout; sessionId: string };

/** Stripe did not answer, so nobody knows yet how the payment ended. */
export function ConfirmingPayment({ checkout, sessionId }: ConfirmingPaymentProps) {
  return (
    <>
      <PageTitle>One moment</PageTitle>
      <Message variant="notice" title="We are still confirming your payment.">
        <p>Do not pay again. Check again in a minute, and your order shows here.</p>
      </Message>
      <PaidItem checkout={checkout} />
      <ButtonLink href={checkoutCompletePath(sessionId)} prefetch={false}>
        Check again
      </ButtonLink>
    </>
  );
}
