import type { Metadata } from "next";
import { PageMain } from "@/components/ui/page-main";
import { PageTitle } from "@/components/ui/page-title";
import { TextLink } from "@/components/ui/text-link";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import { EmailRequest } from "@/features/accounts/components/email-request";

export const metadata: Metadata = { title: "Reset password" };

/** Sends a link for choosing a new password. */
export default function ForgotPasswordPage() {
  return (
    <PageMain width="narrow">
      <EmailRequest
        kind="password-reset"
        heading={
          <>
            <PageTitle>Reset password</PageTitle>
            <p>Enter your email and we will send a reset link.</p>
          </>
        }
      />
      <TextLink href={ACCOUNT_PATHS.signIn}>Go to sign in</TextLink>
    </PageMain>
  );
}
