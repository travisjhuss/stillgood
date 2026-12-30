"use client";

import { useActionState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { TextField } from "@/components/ui/field";
import { findFieldError, listFieldErrors, type FieldError } from "@/components/ui/field-errors";
import { FormLayout } from "@/components/ui/form-layout";
import { Message } from "@/components/ui/message";
import { SubmitButton } from "@/components/ui/submit-button";
import { ACCOUNT_PATHS } from "../account-paths";
import { saveNewPassword } from "../account-requests";
import { PASSWORD_MIN_LENGTH, newPasswordSchema } from "../account-rules";
import { describeAuthProblem, type FormProblem } from "../auth-problems";
import { FormFeedback } from "./form-feedback";

type NewPasswordState = { errors?: FieldError[]; problem?: FormProblem; saved?: boolean };

const LINK_USED: FormProblem = {
  title: "That reset link no longer works.",
  detail: "Links last 1 hour and work once. Ask for a new one from the sign-in page.",
};

/** Saves a new password. The token comes from the emailed link. */
export function NewPasswordForm({ token }: { token: string }) {
  const [state, formAction] = useActionState(
    async (_previous: NewPasswordState, form: FormData): Promise<NewPasswordState> => {
      const details = newPasswordSchema.safeParse(Object.fromEntries(form));
      if (!details.success) return { errors: listFieldErrors(details.error) };

      const { error } = await saveNewPassword(token, details.data.password);
      if (!error) return { saved: true };
      return { problem: error.code === "INVALID_TOKEN" ? LINK_USED : describeAuthProblem(error) };
    },
    {},
  );

  if (state.saved) {
    return (
      <div className="flex max-w-xl flex-col gap-6">
        <Message variant="notice" title="Your new password is saved.">
          <p>Any other devices have been signed out.</p>
        </Message>
        <ButtonLink href={ACCOUNT_PATHS.signIn}>Sign in</ButtonLink>
      </div>
    );
  }

  const errors = state.errors ?? [];
  return (
    <FormLayout action={formAction}>
      <FormFeedback errors={errors} problem={state.problem} />
      <TextField
        id="password"
        name="password"
        label="New password"
        type="password"
        autoComplete="new-password"
        required
        hint={`At least ${PASSWORD_MIN_LENGTH} characters. Pasting and password managers work.`}
        error={findFieldError(errors, "password")}
      />
      <SubmitButton pendingLabel="Saving">Save password</SubmitButton>
    </FormLayout>
  );
}
