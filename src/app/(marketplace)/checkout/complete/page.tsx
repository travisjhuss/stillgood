import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { SESSION_PARAM, checkoutPath } from "@/features/checkout/checkout-paths";
import {
  ConfirmingPayment,
  OrderPlaced,
  PaymentRefunded,
  RefundDue,
} from "@/features/checkout/components/payment-results";
import { findPaymentResult } from "@/features/checkout/payment-result";
import { readVisitorKey } from "@/features/checkout/visitor-key";
import { orderPath } from "@/features/orders/order-paths";
import { readAppUrl } from "@/lib/app-url";
import { canReceiveEmail } from "@/lib/email/send-email";

export const metadata: Metadata = {
  title: "Your payment",
  robots: { index: false },
  referrer: "no-referrer",
};

/** Where buyers land after paying. Only the browser that paid can see it. */
export default async function CheckoutCompletePage({
  searchParams,
}: PageProps<"/checkout/complete">) {
  const sessionId = (await searchParams)[SESSION_PARAM];
  const payment = await findPaymentResult(await readVisitorKey(), sessionId);
  if (payment.result === "not-found") notFound();
  if (payment.result === "unpaid") redirect(checkoutPath(payment.listingId));

  return (
    <PageMain width="narrow">
      {payment.result === "ordered" && (
        <OrderPlaced
          checkout={payment.checkout}
          orderPath={orderPath(payment.accessToken)}
          orderUrl={`${readAppUrl()}${orderPath(payment.accessToken)}`}
          receiptEmail={canReceiveEmail(payment.buyerEmail) ? payment.buyerEmail : null}
        />
      )}
      {payment.result === "refunded" && <PaymentRefunded checkout={payment.checkout} />}
      {payment.result === "refund-due" && <RefundDue checkout={payment.checkout} />}
      {payment.result === "confirming" && (
        <ConfirmingPayment checkout={payment.checkout} sessionId={String(sessionId)} />
      )}
    </PageMain>
  );
}
