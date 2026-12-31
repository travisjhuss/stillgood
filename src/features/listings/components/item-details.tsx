import Link from "next/link";
import type { ReactNode } from "react";
import { PageTitle } from "@/components/ui/page-title";
import { publicStorePath } from "@/features/stores/store-paths";
import type { Item } from "../item";
import { formatPrice } from "../price";
import { PhotoViewer } from "./photo-viewer";

const RETURNS = "Only if not as described or never arrives";

type ItemDetailsProps = {
  item: Item;
  /** What stands where buyers find the Buy button. */
  purchase: ReactNode;
};

/** The item page's content, also used for the seller's preview. */
export function ItemDetails({ item, purchase }: ItemDetailsProps) {
  const facts = [
    { label: "Size on tag", text: item.size },
    { label: "Flaws", text: item.flaws },
    { label: "Materials", text: item.materials },
    { label: "Brand", text: item.brand },
    { label: "Returns", text: RETURNS },
  ].filter(({ text }) => text);

  return (
    <article className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_27.5rem] lg:gap-16">
      <PhotoViewer photos={item.photos} />
      <div className="flex min-w-0 flex-col gap-6">
        <div className="flex flex-col items-start gap-2">
          <PageTitle>{item.name}</PageTitle>
          <p className="text-muted">
            {item.era} · {item.condition}
          </p>
          <p className="bg-pink px-3 py-0.5 text-price font-medium">
            {formatPrice(item.priceCents)}
          </p>
          <p className="text-small text-muted">Shipping shown before you pay</p>
        </div>
        {purchase}
        {item.measurements.length > 0 && (
          <section className="flex flex-col gap-2 pr-1.5">
            <h2 className="caps-label">Flat measurements, inches</h2>
            <dl className="grid grid-cols-2 gap-y-3 border-2 border-ink py-3 text-center shadow-block-violet sm:grid-cols-4">
              {item.measurements.map(({ label, inches }) => (
                <div key={label} className="flex flex-col-reverse px-1">
                  <dt className="text-label text-muted">{label}</dt>
                  <dd className="text-price font-light">{inches}</dd>
                </div>
              ))}
            </dl>
          </section>
        )}
        <p className="wrap-anywhere whitespace-pre-line">{item.description}</p>
        <dl className="border-t border-rule">
          {facts.map(({ label, text }) => (
            <div key={label} className="flex justify-between gap-4 border-b border-rule py-3">
              <dt className="shrink-0 text-muted">{label}</dt>
              <dd className="min-w-0 text-right wrap-anywhere">{text}</dd>
            </div>
          ))}
        </dl>
        <Link
          href={publicStorePath(item.store.slug)}
          className="flex min-h-13 items-center justify-between gap-4 border-b border-ink no-underline hover:underline"
        >
          <span className="min-w-0 wrap-anywhere">{item.store.name}</span>
          <span className="caps-label">Visit</span>
        </Link>
      </div>
    </article>
  );
}
