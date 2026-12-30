"use client";

import { useActionState, type ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { findFieldError, listFieldErrors, type FieldError } from "@/components/ui/field-errors";
import { FormLayout } from "@/components/ui/form-layout";
import { SubmitButton } from "@/components/ui/submit-button";
import { ACCOUNT_PATHS } from "../account-paths";
import { requestConfirmation, requestPasswordReset } from "../account-requests";
import { emailSchema } from "../account-rules";
import { describeAuthProblem, type FormProblem } from "../auth-problems";
import { EmailSent } from "./email-sent";
import { FormFeedback } from "./form-feedback";

const REQUESTS = {
  "password-reset": { send: requestPasswordReset, label: "Send reset link" },
  confirmation: { send: requestConfirmation, label: "Send a new link" },
};

type EmailRequestState = {
  email: string;
  errors?: FieldError[];
  problem?: FormProblem;
  sent?: boolean;
};

type EmailRequestProps = {
  /** Which link to send. */
  kind: keyof typeof REQUESTS;
  /** Shown above the form until the email is sent. */
  heading: ReactNode;
};

/** Asks for an email address and sends it a link. Never says whether the email has an account. */
export function EmailRequest({ kind, heading }: EmailRequestProps) {
  const request = REQUESTS[kind];
  const [state, formAction] = useActionState(
    async (_previous: EmailRequestState, form: FormData): Promise<EmailRequestState> => {
      const email = String(form.get("email"));
      const details = emailSchema.safeParse({ email });
      if (!details.success) return { email, errors: listFieldErrors(details.error) };

      const { error } = await request.send(details.data.email);
      return error ? { email, problem: describeAuthProblem(error) } : { email, sent: true };
    },
    { email: "" },
  );

  if (state.sent) {
    return (
      <EmailSent title="If that email has an account, a link is on its way.">
        <ButtonLink href={ACCOUNT_PATHS.signIn}>Back to sign in</ButtonLink>
      </EmailSent>
    );
  }

  const errors = state.errors ?? [];
  return (
    <>
      {heading}
      <FormLayout action={formAction}>
        <FormFeedback errors={errors} problem={state.problem} />
        <TextField
          id="email"
          name="email"
          label="Email"
          type="email"
          autoComplete="email"
          required
          defaultValue={state.email}
          error={findFieldError(errors, "email")}
        />
        <SubmitButton pendingLabel="Sending">{request.label}</SubmitButton>
      </FormLayout>
    </>
  );
}
