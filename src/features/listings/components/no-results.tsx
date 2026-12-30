import { ButtonLink } from "@/components/ui/button";
import { EmptyMessage } from "@/components/ui/empty-message";
import { SHOP_PARAMS, shopPath, type ShopParams } from "../shop-filters";

/** Shown when nothing in the shop fits the search and filters, or nothing is for sale at all. */
export function NoResults({ params }: { params: ShopParams }) {
  const { [SHOP_PARAMS.search]: search, ...rest } = params;
  if (!search && Object.keys(rest).length === 0) {
    return <EmptyMessage title="Nothing here yet" text="No pieces are for sale right now." />;
  }

  return (
    <EmptyMessage
      title="Nothing matches yet"
      text={`No pieces ${search ? `for “${search}”` : "fit those choices"}. Vintage stock changes often.`}
    >
      {search && Object.keys(rest).length > 0 && (
        <ButtonLink href={shopPath(rest)}>Clear search</ButtonLink>
      )}
      <ButtonLink variant="outline" href={shopPath({})}>
        Browse all
      </ButtonLink>
    </EmptyMessage>
  );
}
