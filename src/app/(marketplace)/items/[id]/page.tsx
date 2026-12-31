import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { BuyPanel } from "@/features/checkout/components/buy-panel";
import { SoldItem } from "@/features/checkout/components/item-notices";
import { readVisitorKey } from "@/features/checkout/visitor-key";
import { ItemDetails } from "@/features/listings/components/item-details";
import { findPublicItem } from "@/features/listings/shop-queries";

/** Uses the item's name and description in the browser tab and in search results. */
export async function generateMetadata({ params }: PageProps<"/items/[id]">): Promise<Metadata> {
  const found = await findPublicItem((await params).id, await readVisitorKey());
  return found ? { title: found.item.name, description: found.item.description } : {};
}

/** An item's public page, with the Buy button or the reason it cannot be bought. */
export default async function ItemPage({ params }: PageProps<"/items/[id]">) {
  const found = await findPublicItem((await params).id, await readVisitorKey());
  if (!found) notFound();
  const { item, availability } = found;

  if (availability === "sold") {
    return (
      <PageMain width="narrow">
        <SoldItem item={item} />
      </PageMain>
    );
  }
  return (
    <PageMain>
      <ItemDetails
        item={item}
        purchase={<BuyPanel listingId={item.id} availability={availability} />}
      />
    </PageMain>
  );
}
