import { randomUUID } from "node:crypto";
import { waitForEmailLink } from "@/lib/email/testing/local-emails";
import { auth } from "@/lib/auth";
import { ACCOUNT_PATHS } from "../account-paths";

const AUTH_URL = "http://localhost:3000/api/auth";
export const TEST_PASSWORD = "only-for-tests";

/** Makes details that no other test uses, all within the one-inbox email limit. */
export function newAccountDetails() {
  const tag = randomUUID().slice(0, 8);
  return {
    email: `seller+${tag}@example.com`,
    username: `Seller_${tag}`,
    name: `Seller_${tag}`,
    password: TEST_PASSWORD,
    callbackURL: ACCOUNT_PATHS.confirmEmail,
  };
}

/** Sends a request to an account endpoint, the way a browser on our own site would. */
export function postToAuth(path: string, body: object, cookie = ""): Promise<Response> {
  return auth.handler(
    new Request(`${AUTH_URL}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: "http://localhost:3000", cookie },
      body: JSON.stringify(body),
    }),
  );
}

/** Opens an emailed link. */
export function openAuthLink(url: string): Promise<Response> {
  return auth.handler(new Request(url));
}

/** Returns the cookies a response sets, ready to send back. */
export function readCookies(response: Response): string {
  return response.headers
    .getSetCookie()
    .map((cookie) => cookie.split(";")[0])
    .join("; ");
}

/** Signs up, confirms the email and returns the details with a signed-in cookie. */
export async function createSignedInAccount() {
  const details = newAccountDetails();
  await postToAuth("/sign-up/email", details);
  const link = await waitForEmailLink(details.email, "Confirm your email for Stillgood");
  return { ...details, cookie: readCookies(await openAuthLink(link)) };
}
