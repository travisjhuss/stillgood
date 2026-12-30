import { PageMain } from "@/components/ui/page-main";
import { Pagination } from "@/components/ui/pagination";
import { CategoryTabs } from "@/features/listings/components/category-tabs";
import { FilterPanel } from "@/features/listings/components/filter-panel";
import { ItemGrid } from "@/features/listings/components/item-grid";
import { NoResults } from "@/features/listings/components/no-results";
import { ShopSearch } from "@/features/listings/components/shop-search";
import { StoreOfTheWeek } from "@/features/listings/components/store-of-the-week";
import { countPieces } from "@/features/listings/count-pieces";
import {
  SHOP_PARAMS,
  readShopParams,
  shopPath,
  toShopFilters,
} from "@/features/listings/shop-filters";
import { listFeaturableStores, searchItems } from "@/features/listings/shop-queries";
import { pickStoreOfTheWeek } from "@/features/stores/store-of-the-week";

/** The shop: the store of the week, then every item for sale with search and filters. */
export default async function ShopPage({ searchParams }: PageProps<"/">) {
  const params = readShopParams(await searchParams);
  const [{ items, itemCount, page, pageCount }, featurableStores] = await Promise.all([
    searchItems(toShopFilters(params)),
    listFeaturableStores(),
  ]);
  const featured = pickStoreOfTheWeek(featurableStores, new Date());

  return (
    <>
      {featured && <StoreOfTheWeek store={featured} />}
      <PageMain>
        <h1 className="sr-only">Shop</h1>
        <div className="flex flex-col gap-2">
          <ShopSearch params={params} />
          <CategoryTabs params={params} />
          <div className="relative">
            {/* Beside the filter button, which opens a panel as wide as the page. */}
            <p className="absolute top-0 left-0 flex min-h-11 items-center text-small text-muted">
              {countPieces(itemCount)}
            </p>
            <FilterPanel params={params} />
          </div>
        </div>
        {items.length > 0 ? <ItemGrid items={items} /> : <NoResults params={params} />}
        <Pagination
          page={page}
          pageCount={pageCount}
          toPath={(target) => shopPath({ ...params, [SHOP_PARAMS.page]: String(target) })}
        />
      </PageMain>
    </>
  );
}
