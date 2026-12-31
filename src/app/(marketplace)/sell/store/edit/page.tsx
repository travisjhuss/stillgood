import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { TextLink } from "@/components/ui/text-link";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { StoreForm } from "@/features/stores/components/store-form";
import { STORE_PATHS } from "@/features/stores/store-paths";
import { findOwnStore } from "@/features/stores/store-queries";

export const metadata: Metadata = { title: "Edit store details" };

/** Lets a seller change their own store's details. */
export default async function EditStorePage() {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signIn);
  const store = await findOwnStore(user.id);
  if (!store) redirect(STORE_PATHS.create);

  const values = {
    name: store.name,
    bio: store.bio,
    tags: store.aestheticTags.join(", "),
    street: store.shipFromStreet,
    unit: store.shipFromUnit ?? "",
    city: store.shipFromCity,
    state: store.shipFromState,
    zip: store.shipFromZip,
  };

  return (
    <PageMain width="narrow">
      <PageTitle>Store details</PageTitle>
      <StoreForm store={{ slug: store.slug, values }} />
      <TextLink href={STORE_PATHS.home}>Back to your store</TextLink>
    </PageMain>
  );
}
