import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { Pagination } from "@/components/ui/pagination";
import { ItemGrid } from "@/features/listings/components/item-grid";
import { SHOP_PARAMS, readShopParams } from "@/features/listings/shop-filters";
import { listStoreItems } from "@/features/listings/shop-queries";
import { EmptyRacks } from "@/features/stores/components/empty-racks";
import { publicStorePath } from "@/features/stores/store-paths";
import { findPublicStore } from "@/features/stores/store-queries";

/** Uses the store's name and bio in the browser tab and in search results. */
export async function generateMetadata({ params }: PageProps<"/stores/[slug]">): Promise<Metadata> {
  const store = await findPublicStore((await params).slug);
  return store ? { title: store.name, description: store.bio || undefined } : {};
}

/** A store's public page with its items. Milestone 4 adds its own look. */
export default async function StorePage({ params, searchParams }: PageProps<"/stores/[slug]">) {
  const store = await findPublicStore((await params).slug);
  if (!store) notFound();
  const requestedPage = Number(readShopParams(await searchParams)[SHOP_PARAMS.page] ?? 1);
  const { items, page, pageCount } = await listStoreItems(store.id, requestedPage);

  return (
    <PageMain>
      <PageTitle>{store.name}</PageTitle>
      {store.bio && <p className="max-w-xl wrap-anywhere whitespace-pre-line">{store.bio}</p>}
      {store.aestheticTags.length > 0 && (
        <ul aria-label="Style tags" className="flex flex-wrap gap-2">
          {store.aestheticTags.map((tag) => (
            <li key={tag} className="caps-label bg-pink px-2 py-0.5">
              {tag}
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 ? <ItemGrid items={items} /> : <EmptyRacks />}
      <Pagination
        page={page}
        pageCount={pageCount}
        toPath={(target) => `${publicStorePath(store.slug)}?${SHOP_PARAMS.page}=${target}`}
      />
    </PageMain>
  );
}
