import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { EmptyMessage } from "@/components/ui/empty-message";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { StoreList } from "@/features/listings/components/store-list";
import { listOpenStores } from "@/features/listings/shop-queries";

export const metadata: Metadata = {
  title: "Stores",
  description: "Every vintage store on Stillgood, from A to Z.",
};

/** Every store with something for sale, from A to Z. */
export default async function StoresPage() {
  const stores = await listOpenStores();

  return (
    <PageMain>
      <div className="flex flex-col gap-1">
        <PageTitle>Stores</PageTitle>
        {stores.length > 0 && (
          <p className="text-small text-muted">
            {stores.length} {stores.length === 1 ? "store" : "stores"}, A to Z
          </p>
        )}
      </div>
      {stores.length > 0 ? (
        <StoreList stores={stores} />
      ) : (
        <EmptyMessage title="No stores yet" text="Stores show here once they list something.">
          <ButtonLink variant="outline" href="/sell">
            Open a store
          </ButtonLink>
        </EmptyMessage>
      )}
    </PageMain>
  );
}
