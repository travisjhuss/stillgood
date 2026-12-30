import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { ItemDetails } from "@/features/listings/components/item-details";
import { findPublicItem } from "@/features/listings/shop-queries";

/** Uses the item's name and description in the browser tab and in search results. */
export async function generateMetadata({ params }: PageProps<"/items/[id]">): Promise<Metadata> {
  const item = await findPublicItem((await params).id);
  return item ? { title: item.name, description: item.description } : {};
}

/** A published item's public page. */
export default async function ItemPage({ params }: PageProps<"/items/[id]">) {
  const item = await findPublicItem((await params).id);
  if (!item) notFound();

  return (
    <PageMain>
      <ItemDetails item={item} />
    </PageMain>
  );
}
