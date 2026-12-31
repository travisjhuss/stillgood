import { SiteHeader } from "@/components/ui/site-header";
import { getCurrentUser } from "../current-user";
import { signOut } from "../sign-out-action";

/** The marketplace header, with Sign in or Sign out to match the visitor. */
export async function MarketplaceHeader() {
  const user = await getCurrentUser();
  return <SiteHeader signOutAction={user && signOut} />;
}
