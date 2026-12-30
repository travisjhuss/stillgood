import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { STORE_PATHS, publicStorePath } from "@/features/stores/store-paths";
import { findOwnStore } from "@/features/stores/store-queries";

export const metadata: Metadata = { title: "Your store" };

/** The seller's starting point. Sends new sellers to their next setup step. */
export default async function SellPage() {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signUp);
  const store = await findOwnStore(user.id);
  if (!store) redirect(STORE_PATHS.create);

  return (
    <PageMain>
      <PageTitle>{store.name}</PageTitle>
      <p>Your store is open. Listing items is the next part of Stillgood to be built.</p>
      <div className="flex max-w-xl flex-col gap-6">
        <ButtonLink href={publicStorePath(store.slug)}>View your store</ButtonLink>
        <ButtonLink variant="outline" href={STORE_PATHS.edit}>
          Edit store details
        </ButtonLink>
      </div>
    </PageMain>
  );
}
