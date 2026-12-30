import type { FieldError } from "@/components/ui/field-errors";
import { SIGN_UP_LIMITED } from "@/lib/auth-error-codes";

const TOO_MANY_REQUESTS = 429;

/** The parts of a Better Auth error that the forms use. */
type AuthError = { status?: number; code?: string };

/** What went wrong and what to do about it. */
export type FormProblem = { title: string; detail: string };

const UNKNOWN_PROBLEM: FormProblem = {
  title: "That did not work.",
  detail: "Check your connection and try again in a moment.",
};

const PROBLEMS: Record<string, FormProblem> = {
  [SIGN_UP_LIMITED]: {
    title: "Sign-ups are limited while Stillgood is being built.",
    detail: "Only test accounts can be made for now. No account was saved.",
  },
  INVALID_EMAIL_OR_PASSWORD: {
    title: "That email and password do not match.",
    detail: "Try again, or reset your password.",
  },
};

const FIELD_ERRORS: Record<string, FieldError> = {
  USERNAME_IS_ALREADY_TAKEN: {
    fieldId: "username",
    message: "That username is taken. Try another one.",
  },
};

/** Finds the mistake in one field that a refused request points to, if there is one. */
export function findAuthFieldError({ code = "" }: AuthError): FieldError | undefined {
  return FIELD_ERRORS[code];
}

/** Explains a refused request in plain words. */
export function describeAuthProblem({ status, code = "" }: AuthError): FormProblem {
  if (status === TOO_MANY_REQUESTS) {
    return { title: "Too many tries.", detail: "Wait a minute, then try again." };
  }
  return PROBLEMS[code] ?? UNKNOWN_PROBLEM;
}
