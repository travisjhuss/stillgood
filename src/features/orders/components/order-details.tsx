import { ButtonLink } from "@/components/ui/button";
import { PageTitle } from "@/components/ui/page-title";
import { SectionHeading } from "@/components/ui/section-heading";
import { ItemSummary } from "@/features/listings/components/item-summary";
import { formatExactPrice } from "@/features/listings/price";
import { publicStorePath } from "@/features/stores/store-paths";
import type { PrivateOrder } from "../order-queries";

const DATE_FORMAT = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "America/Chicago",
});

/** What the private order link shows. Milestone 7 adds the steps after payment. */
export function OrderDetails({ order }: { order: PrivateOrder }) {
  const { item } = order;
  return (
    <>
      <PageTitle>Your order</PageTitle>
      <ItemSummary name={item.name} photoUrl={item.photoUrl}>
        <p className="wrap-anywhere">From {item.storeName}</p>
        <p>{formatExactPrice(order.itemPriceCents + order.shippingCents)} with shipping</p>
      </ItemSummary>
      <section className="flex flex-col gap-4.5">
        <SectionHeading numeral="I">Progress</SectionHeading>
        <ol>
          <ProgressStep name="Paid" state="Done" text={DATE_FORMAT.format(order.createdAt)} />
          <ProgressStep
            name="Shipped"
            state="Next"
            text="The seller ships within 3 business days."
          />
        </ol>
      </section>
      <p className="text-small text-muted">
        This link is private. Keep it, because it is how you get back to this order.
      </p>
      <ButtonLink variant="outline" href={publicStorePath(item.storeSlug)}>
        More from this store
      </ButtonLink>
    </>
  );
}

type ProgressStepProps = { name: string; state: "Done" | "Next"; text: string };

function ProgressStep({ name, state, text }: ProgressStepProps) {
  return (
    <li className="flex gap-3.5 py-2.5">
      <span
        aria-hidden="true"
        className={`mt-1 size-3.5 shrink-0 rotate-45 border-2 border-ink ${state === "Done" ? "bg-ink" : "bg-paper"}`}
      />
      <div>
        <p className="font-medium">
          {name} <span className="text-small font-normal text-muted">· {state}</span>
        </p>
        <p className="text-small text-muted">{text}</p>
      </div>
    </li>
  );
}
