import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { EmailRequest } from "@/features/accounts/components/email-request";
import { getCurrentUser } from "@/features/accounts/current-user";

export const metadata: Metadata = { title: "Confirm your email" };

/** Opened from a confirmation email, after Better Auth has checked the link. */
export default async function ConfirmEmailPage({ searchParams }: PageProps<"/confirm-email">) {
  const { error } = await searchParams;

  if (error) {
    return (
      <PageMain width="narrow">
        <EmailRequest
          kind="confirmation"
          heading={
            <>
              <PageTitle>Link expired</PageTitle>
              <Message variant="error" title="That link no longer works.">
                <p>Links last 1 hour. We can email you a new one.</p>
              </Message>
            </>
          }
        />
      </PageMain>
    );
  }

  if (await getCurrentUser()) redirect(ACCOUNT_PATHS.afterSignIn);

  // The link signs people in only the first time, such as when a mail app opened it already.
  return (
    <PageMain width="narrow">
      <PageTitle>Almost there</PageTitle>
      <p>Sign in to finish setting up your store.</p>
      <ButtonLink href={ACCOUNT_PATHS.signIn}>Sign in</ButtonLink>
    </PageMain>
  );
}
