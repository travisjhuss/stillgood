import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { TextLink } from "@/components/ui/text-link";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { getCurrentUser } from "@/features/accounts/current-user";
import { ThemeForm } from "@/features/stores/components/theme-form";
import { STORE_PATHS } from "@/features/stores/store-paths";
import { findOwnStore } from "@/features/stores/store-queries";
import { parseStoreTheme } from "@/features/stores/store-theme";

export const metadata: Metadata = { title: "Style your store" };

/** Step 3 of opening a store: its look. Sellers come back here to change it. */
export default async function StyleStorePage() {
  const user = await getCurrentUser();
  if (!user) redirect(ACCOUNT_PATHS.signIn);
  const store = await findOwnStore(user.id);
  if (!store) redirect(STORE_PATHS.create);

  const theme = parseStoreTheme(store.theme);
  // Only what the page shows, so the private address never reaches the browser.
  const { name, slug, bio } = store;

  return (
    <PageMain width="narrow">
      <PageTitle>Style your store</PageTitle>
      {!theme && <p className="text-small text-muted">Step 3 of 3 · Style</p>}
      <ThemeForm store={{ name, slug, bio }} savedTheme={theme} />
      <TextLink href={STORE_PATHS.home}>{theme ? "Back to your store" : "Skip for now"}</TextLink>
    </PageMain>
  );
}
