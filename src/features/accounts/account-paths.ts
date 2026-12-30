/** Addresses used by account pages, emails and redirects. */
export const ACCOUNT_PATHS = {
  signIn: "/sign-in",
  signUp: "/sell/account",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  confirmEmail: "/confirm-email",
  /** Sends each person to the next step of their store setup. */
  afterSignIn: "/sell",
} as const;
