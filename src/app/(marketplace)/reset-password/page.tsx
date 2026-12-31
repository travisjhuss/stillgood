import type { Metadata } from "next";
import { ButtonLink } from "@/components/ui/button";
import { Message } from "@/components/ui/message";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { NewPasswordForm } from "@/features/accounts/components/new-password-form";

export const metadata: Metadata = { title: "New password" };

/** Opened from a reset email. The address holds a token, or an error if the link expired. */
export default async function ResetPasswordPage({ searchParams }: PageProps<"/reset-password">) {
  const { token } = await searchParams;

  if (typeof token === "string" && token) {
    return (
      <PageMain width="narrow">
        <PageTitle>New password</PageTitle>
        <NewPasswordForm token={token} />
      </PageMain>
    );
  }

  return (
    <PageMain width="narrow">
      <PageTitle>Link expired</PageTitle>
      <div className="flex flex-col gap-6">
        <Message variant="error" title="That reset link no longer works.">
          <p>Links last 1 hour and work once.</p>
        </Message>
        <ButtonLink href={ACCOUNT_PATHS.forgotPassword}>Send a new link</ButtonLink>
      </div>
    </PageMain>
  );
}
