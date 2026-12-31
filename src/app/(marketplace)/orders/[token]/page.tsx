import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { OrderDetails } from "@/features/orders/components/order-details";
import { findOrderByToken } from "@/features/orders/order-queries";

export const metadata: Metadata = {
  title: "Your order",
  // The address is the key to the order, so it must not reach search engines or other sites.
  robots: { index: false },
  referrer: "no-referrer",
};

/** The page behind a private order link. No account is needed, only the link. */
export default async function OrderPage({ params }: PageProps<"/orders/[token]">) {
  const order = await findOrderByToken((await params).token);
  return (
    <PageMain width="narrow">
      {order ? (
        <OrderDetails order={order} />
      ) : (
        <>
          <PageTitle>Order not found</PageTitle>
          <p>This link does not open an order. Copy the whole link again and check the end of it.</p>
          <ButtonLink href="/">Back to shopping</ButtonLink>
        </>
      )}
    </PageMain>
  );
}
