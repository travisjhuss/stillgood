"use client";

import { useActionState, type ReactNode } from "react";
import { TextField } from "@/components/ui/field";
import { findFieldError, listFieldErrors, type FieldError } from "@/components/ui/field-errors";
import { FormLayout } from "@/components/ui/form-layout";
import { SubmitButton } from "@/components/ui/submit-button";
import { signUp } from "../account-requests";
import { PASSWORD_MIN_LENGTH, signUpSchema } from "../account-rules";
import { describeAuthProblem, findAuthFieldError, type FormProblem } from "../auth-problems";
import { ConfirmationSent } from "./confirmation-sent";
import { FormFeedback } from "./form-feedback";

type SignUpState = {
  email: string;
  username: string;
  errors?: FieldError[];
  problem?: FormProblem;
  sent?: boolean;
};

/** Checks the details, asks for the account, and returns what to show next. */
async function submitSignUp(_previous: SignUpState, form: FormData): Promise<SignUpState> {
  const values = { email: String(form.get("email")), username: String(form.get("username")) };
  const details = signUpSchema.safeParse(Object.fromEntries(form));
  if (!details.success) return { ...values, errors: listFieldErrors(details.error) };

  const { error } = await signUp(details.data);
  if (!error) return { ...values, email: details.data.email, sent: true };

  const fieldError = findAuthFieldError(error);
  if (fieldError) return { ...values, errors: [fieldError] };
  return { ...values, problem: describeAuthProblem(error) };
}

/** The account form. Shows the heading passed in until the confirmation email is sent. */
export function SignUp({ heading }: { heading: ReactNode }) {
  const [state, formAction] = useActionState(submitSignUp, { email: "", username: "" });
  if (state.sent) return <ConfirmationSent email={state.email} />;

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
        <TextField
          id="username"
          name="username"
          label="Username"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          required
          defaultValue={state.username}
          hint="Letters, numbers, dots and underscores. You cannot change it later."
          error={findFieldError(errors, "username")}
        />
        <TextField
          id="password"
          name="password"
          label="Password"
          type="password"
          autoComplete="new-password"
          required
          hint={`At least ${PASSWORD_MIN_LENGTH} characters.`}
          error={findFieldError(errors, "password")}
        />
        <SubmitButton pendingLabel="Creating account">Create account</SubmitButton>
        <p className="text-small text-muted">
          We email a link to confirm your address before you set up your store.
        </p>
      </FormLayout>
    </>
  );
}
