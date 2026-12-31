import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MAIN_CONTENT_ID } from "@/components/ui/page-main";
import { Pagination } from "@/components/ui/pagination";
import { getCurrentUser } from "@/features/accounts/current-user";
import { signOut } from "@/features/accounts/sign-out-action";
import { FeaturedItems } from "@/features/listings/components/featured-items";
import { StoreItemGrid } from "@/features/listings/components/store-item-grid";
import { SHOP_PARAMS, readShopParams } from "@/features/listings/shop-filters";
import { listFeaturedItems, listStoreItems } from "@/features/listings/shop-queries";
import { EmptyRacks } from "@/features/stores/components/empty-racks";
import { StoreHeader } from "@/features/stores/components/store-header";
import { StoreThemeScope } from "@/features/stores/components/store-theme-scope";
import { publicStorePath } from "@/features/stores/store-paths";
import { findPublicStore } from "@/features/stores/store-queries";
import { parseStoreTheme } from "@/features/stores/store-theme";

/** Uses the store's name and bio in the browser tab and in search results. */
export async function generateMetadata({ params }: PageProps<"/stores/[slug]">): Promise<Metadata> {
  const store = await findPublicStore((await params).slug);
  return store ? { title: store.name, description: store.bio || undefined } : {};
}

/** A store's public page in the seller's own style: featured items first, then the rest. */
export default async function StorePage({ params, searchParams }: PageProps<"/stores/[slug]">) {
  const store = await findPublicStore((await params).slug);
  if (!store) notFound();
  const requestedPage = Number(readShopParams(await searchParams)[SHOP_PARAMS.page] ?? 1);
  const [user, featured, { items, page, pageCount }] = await Promise.all([
    getCurrentUser(),
    listFeaturedItems(store.id),
    listStoreItems(store.id, requestedPage),
  ]);
  const hasFeatured = featured.length > 0;

  return (
    <StoreThemeScope theme={parseStoreTheme(store.theme)} className="min-h-dvh">
      <StoreHeader store={store} signOutAction={user && signOut} />
      <main id={MAIN_CONTENT_ID}>
        {page === 1 && <FeaturedItems items={featured} />}
        <div aria-hidden="true" className="store-band" />
        <div className="flex flex-col gap-8 px-6 pt-7 pb-10 md:px-14 md:pt-9 md:pb-16">
          {items.length > 0 && (
            <section className="flex flex-col gap-6">
              <h2 className="caps-label">{hasFeatured ? "More from this store" : "For sale"}</h2>
              <StoreItemGrid items={items} />
            </section>
          )}
          {items.length === 0 && !hasFeatured && <EmptyRacks />}
          <Pagination
            page={page}
            pageCount={pageCount}
            toPath={(target) => `${publicStorePath(store.slug)}?${SHOP_PARAMS.page}=${target}`}
          />
        </div>
      </main>
    </StoreThemeScope>
  );
}
