"use client";

import { useActionState, type ReactNode } from "react";
import { TextField } from "@/components/ui/field";
import { findFieldError, listFieldErrors, type FieldError } from "@/components/ui/field-errors";
import { FormLayout } from "@/components/ui/form-layout";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextLink } from "@/components/ui/text-link";
import { ACCOUNT_PATHS } from "../account-paths";
import { signIn } from "../account-requests";
import { signInSchema } from "../account-rules";
import { describeAuthProblem, type FormProblem } from "../auth-problems";
import { ConfirmationSent } from "./confirmation-sent";
import { FormFeedback } from "./form-feedback";

type SignInState = {
  email: string;
  errors?: FieldError[];
  problem?: FormProblem;
  needsConfirmation?: boolean;
};

/** Signs in and opens the page to return to, or returns what to show next. */
async function submitSignIn(returnPath: string, form: FormData): Promise<SignInState> {
  const email = String(form.get("email"));
  const details = signInSchema.safeParse(Object.fromEntries(form));
  if (!details.success) return { email, errors: listFieldErrors(details.error) };

  const { error } = await signIn(details.data);
  if (error?.code === "EMAIL_NOT_VERIFIED") {
    return { email: details.data.email, needsConfirmation: true };
  }
  if (error) return { email, problem: describeAuthProblem(error) };

  // A full page load, so the header and every page notice the new session.
  window.location.assign(returnPath);
  return { email };
}

type SignInProps = {
  heading: ReactNode;
  /** The page to open afterward. Pass only what readReturnPath allows. */
  returnPath: string;
};

/** The sign-in form. Shows the heading passed in unless the email still needs confirming. */
export function SignIn({ heading, returnPath }: SignInProps) {
  const [state, formAction] = useActionState(
    (_previous: SignInState, form: FormData) => submitSignIn(returnPath, form),
    { email: "" },
  );
  if (state.needsConfirmation) return <ConfirmationSent email={state.email} />;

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
          id="password"
          name="password"
          label="Password"
          type="password"
          autoComplete="current-password"
          required
          error={findFieldError(errors, "password")}
        />
        <TextLink href={ACCOUNT_PATHS.forgotPassword}>Forgot your password?</TextLink>
        <SubmitButton pendingLabel="Signing in">Sign in</SubmitButton>
      </FormLayout>
    </>
  );
}
