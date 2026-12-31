import { ACCOUNT_PATHS } from "./account-paths";

/** Names the page to come back to in the sign-in page's address. */
export const RETURN_PARAM = "next";

/** Only a checkout sends people to sign in and back. */
const CHECKOUT_PATTERN = /^\/checkout\/[0-9a-f-]{36}$/;

/** Address of the sign-in page that comes back to a checkout. */
export const signInAndReturnPath = (path: string) =>
  `${ACCOUNT_PATHS.signIn}?${RETURN_PARAM}=${encodeURIComponent(path)}`;

/**
 * Returns where to go after signing in. Anyone can write the address, so only pages listed
 * here are allowed. Otherwise a link could sign people in and then send them to a fake site.
 */
export function readReturnPath(value: string | string[] | undefined): string {
  return typeof value === "string" && CHECKOUT_PATTERN.test(value)
    ? value
    : ACCOUNT_PATHS.afterSignIn;
}
