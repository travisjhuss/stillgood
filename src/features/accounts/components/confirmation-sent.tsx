"use client";

import { useActionState } from "react";
import { SubmitButton } from "@/components/ui/submit-button";
import { requestConfirmation } from "../account-requests";
import { describeAuthProblem, type FormProblem } from "../auth-problems";
import { EmailSent } from "./email-sent";
import { FormFeedback } from "./form-feedback";

type ResendState = { sentAgain: boolean; problem?: FormProblem };

/** Tells someone to open the link in their email, and lets them ask for another. */
export function ConfirmationSent({ email }: { email: string }) {
  const [state, resend] = useActionState(async (): Promise<ResendState> => {
    const { error } = await requestConfirmation(email);
    return error ? { sentAgain: false, problem: describeAuthProblem(error) } : { sentAgain: true };
  }, { sentAgain: false });

  return (
    <EmailSent title="Open the link we sent to confirm your address.">
      <p>
        Sent to <strong className="font-medium wrap-anywhere">{email}</strong>. Look in your spam
        folder if it is not there in a few minutes.
      </p>
      <FormFeedback problem={state.problem} />
      <form action={resend}>
        <SubmitButton variant="outline" pendingLabel="Sending">
          Send it again
        </SubmitButton>
      </form>
      <p role="status">{state.sentAgain && "Sent again. Use the newest email."}</p>
    </EmailSent>
  );
}
