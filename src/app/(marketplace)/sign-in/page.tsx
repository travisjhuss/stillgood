import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { SignIn } from "@/features/accounts/components/sign-in";
import { getCurrentUser } from "@/features/accounts/current-user";
import { RETURN_PARAM, readReturnPath } from "@/features/accounts/return-path";

export const metadata: Metadata = { title: "Sign in" };

/** Signs in an existing account, with a way to open a store instead. */
export default async function SignInPage({ searchParams }: PageProps<"/sign-in">) {
  const returnPath = readReturnPath((await searchParams)[RETURN_PARAM]);
  if (await getCurrentUser()) redirect(returnPath);

  return (
    <PageMain width="narrow">
      <SignIn heading={<PageTitle>Sign in</PageTitle>} returnPath={returnPath} />
      <div className="flex flex-col gap-4">
        <p>Buying? You do not need an account.</p>
        <ButtonLink variant="outline" href={ACCOUNT_PATHS.signUp}>
          Open a store
        </ButtonLink>
      </div>
    </PageMain>
  );
}
