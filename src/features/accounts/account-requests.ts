import { authClient } from "@/lib/auth-client";
import { ACCOUNT_PATHS } from "./account-paths";

type RequestResult = { error: { status?: number; code?: string } | null };

/** Treats a lost connection like any other refused request, so forms handle one kind of error. */
async function send(request: Promise<RequestResult>): Promise<RequestResult> {
  try {
    return await request;
  } catch {
    return { error: {} };
  }
}

/** Creates an account and emails a link to confirm the address. */
export function signUp(details: { email: string; username: string; password: string }) {
  return send(
    authClient.signUp.email({
      ...details,
      // Better Auth requires a name. The server sets it to the username as well.
      name: details.username,
      callbackURL: ACCOUNT_PATHS.confirmEmail,
    }),
  );
}

/** Signs in. If the email is not confirmed yet, the server emails a new link and refuses. */
export function signIn(details: { email: string; password: string }) {
  return send(authClient.signIn.email({ ...details, callbackURL: ACCOUNT_PATHS.confirmEmail }));
}

/** Emails a new link to confirm an address. Succeeds even if the email has no account. */
export function requestConfirmation(email: string) {
  return send(
    authClient.sendVerificationEmail({ email, callbackURL: ACCOUNT_PATHS.confirmEmail }),
  );
}

/** Emails a password reset link. Succeeds even if the email has no account. */
export function requestPasswordReset(email: string) {
  return send(
    authClient.requestPasswordReset({ email, redirectTo: ACCOUNT_PATHS.resetPassword }),
  );
}

/** Saves a new password, using the token from the emailed link. */
export function saveNewPassword(token: string, newPassword: string) {
  return send(authClient.resetPassword({ token, newPassword }));
}
