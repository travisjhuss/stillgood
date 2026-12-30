import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { username } from "better-auth/plugins";
import { after } from "next/server";
import { db } from "@/db/client";
import * as schema from "@/db/schema";
import { ACCOUNT_PATHS } from "@/features/accounts/account-paths";
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  USERNAME_MAX_LENGTH,
  USERNAME_MIN_LENGTH,
} from "@/features/accounts/account-rules";
import {
  LINK_LIFETIME_SECONDS,
  confirmAddressEmail,
  existingAccountEmail,
  resetPasswordEmail,
} from "@/features/accounts/emails/account-emails";
import { readAppUrl, readTrustedOrigins } from "./app-url";
import { SIGN_UP_LIMITED } from "./auth-error-codes";
import { canReceiveEmail, sendEmail } from "./email/send-email";

const SIGN_UP_ENDPOINT = "/sign-up/email";
const appUrl = readAppUrl();

/** Better Auth reports a missing secret only when it is first used, so check at startup. */
function readAuthSecret(): string {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not set. See .env.example.");
  return secret;
}

/** Applies Stillgood's own sign-up rules before Better Auth handles the request. */
const checkSignUp = createAuthMiddleware(async (ctx) => {
  if (ctx.path !== SIGN_UP_ENDPOINT) return;

  const { email, username } = ctx.body ?? {};
  // Checked before the account is saved, so nobody waits for an email that cannot arrive.
  if (typeof email === "string" && !canReceiveEmail(email)) {
    throw new APIError("FORBIDDEN", {
      code: SIGN_UP_LIMITED,
      message: "Sign-ups are limited while Stillgood is being built.",
    });
  }
  if (typeof username !== "string") {
    throw new APIError("BAD_REQUEST", { code: "USERNAME_REQUIRED", message: "Add a username." });
  }

  // Better Auth merges these over the request. Without them, a request could set a
  // display name that differs from the username and pose as someone else.
  return { context: { body: { name: username, displayUsername: username } } };
});

/** Accounts, passwords and sessions. Use it on the server only. */
export const auth = betterAuth({
  baseURL: appUrl,
  trustedOrigins: readTrustedOrigins(),
  secret: readAuthSecret(),
  database: drizzleAdapter(db, { provider: "pg", schema, usePlural: true, transaction: true }),
  // Features Stillgood does not offer yet, so nothing can reach them.
  disabledPaths: ["/sign-in/username", "/is-username-available", "/update-user"],
  hooks: { before: checkSignUp },
  // Kept in the database because Vercel's servers do not share memory.
  rateLimit: { storage: "database" },
  advanced: {
    // Emails go out after the reply. Otherwise a slow reply would show that an account exists.
    backgroundTasks: { handler: (task) => after(task) },
  },
  emailAndPassword: {
    enabled: true,
    // Also makes sign-up answer the same way whether or not the email has an account.
    requireEmailVerification: true,
    minPasswordLength: PASSWORD_MIN_LENGTH,
    maxPasswordLength: PASSWORD_MAX_LENGTH,
    resetPasswordTokenExpiresIn: LINK_LIFETIME_SECONDS,
    // Signs out anyone who got in with the old password.
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: ({ user, url }) => sendEmail(resetPasswordEmail(user.email, url)),
    onExistingUserSignUp: ({ user }) =>
      sendEmail(existingAccountEmail(user.email, `${appUrl}${ACCOUNT_PATHS.signIn}`)),
  },
  emailVerification: {
    sendOnSignUp: true,
    // Someone who lost the first email gets a new one by signing in.
    sendOnSignIn: true,
    autoSignInAfterVerification: true,
    expiresIn: LINK_LIFETIME_SECONDS,
    sendVerificationEmail: ({ user, url }) => sendEmail(confirmAddressEmail(user.email, url)),
  },
  plugins: [
    username({
      minUsernameLength: USERNAME_MIN_LENGTH,
      maxUsernameLength: USERNAME_MAX_LENGTH,
      immutableUsername: true,
    }),
    // Lets server actions set cookies. Better Auth needs this one last.
    nextCookies(),
  ],
});
