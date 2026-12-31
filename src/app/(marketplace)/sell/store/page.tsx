import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { StoreForm } from "@/features/stores/components/store-form";
import { STORE_PATHS } from "@/features/stores/store-paths";
import { findOwnStore } from "@/features/stores/store-queries";

export const metadata: Metadata = { title: "Set up your store" };

/** Step 2 of opening a store: its details. */
export default async function CreateStorePage() {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signIn);
  if (await findOwnStore(user.id)) redirect(STORE_PATHS.home);

  return (
    <PageMain width="narrow">
      <PageTitle>Your store</PageTitle>
      <p className="text-small text-muted">Step 2 of 2 · Details</p>
      <StoreForm />
    </PageMain>
  );
}
