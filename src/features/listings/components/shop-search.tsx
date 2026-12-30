import { SHOP_PARAMS, type ShopParams } from "../shop-filters";
import { KeptParams } from "./kept-params";

/** The search box. A plain form, so it works before any JavaScript loads. */
export function ShopSearch({ params }: { params: ShopParams }) {
  const search = params[SHOP_PARAMS.search] ?? "";

  return (
    <form action="/" role="search" className="flex items-end gap-4">
      <KeptParams params={params} except={[SHOP_PARAMS.search, SHOP_PARAMS.page]} />
      <input
        // A new key shows the right words after "Clear search" or the Back button.
        key={search}
        type="search"
        name={SHOP_PARAMS.search}
        aria-label="Search"
        placeholder="Search by piece, era or size"
        defaultValue={search}
        maxLength={100}
        className="min-h-11 min-w-0 flex-1 border-b border-field-line bg-paper py-2 text-body-lg placeholder:text-muted"
      />
      <button
        type="submit"
        className="caps-label min-h-11 min-w-11 cursor-pointer hover:underline"
      >
        Search
      </button>
    </form>
  );
}
