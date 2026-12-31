import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { TextLink } from "@/components/ui/text-link";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { SignUp } from "@/features/accounts/components/sign-up";
import { getCurrentUser } from "@/features/accounts/current-user";

export const metadata: Metadata = { title: "Open a store" };

/** Step 1 of opening a store: the seller's account. */
export default async function SellerAccountPage() {
  if (await getCurrentUser()) redirect(ACCOUNT_PATHS.afterSignIn);

  return (
    <PageMain width="narrow">
      <SignUp
        heading={
          <>
            <PageTitle>Open a store</PageTitle>
            <p className="text-small text-muted">Step 1 of 3 · Your account</p>
          </>
        }
      />
      <TextLink href={ACCOUNT_PATHS.signIn}>Have an account? Sign in</TextLink>
    </PageMain>
  );
}
