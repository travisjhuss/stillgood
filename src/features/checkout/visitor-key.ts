import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { cache } from "react";

const COOKIE_NAME = "stillgood_buyer";
const KEY_BYTES = 32;
const KEY_PATTERN = /^[A-Za-z0-9_-]{43}$/;
const COOKIE_LIFETIME_SECONDS = 30 * 24 * 60 * 60;

/**
 * Returns this browser's secret key, or null if it never started a checkout. The key is how
 * the server knows who holds an item, because buyers do not need an account.
 */
export const readVisitorKey = cache(async (): Promise<string | null> => {
  const key = (await cookies()).get(COOKIE_NAME)?.value;
  return key && KEY_PATTERN.test(key) ? key : null;
});

/** Returns this browser's key and makes one if needed. Only works in a server action. */
export async function getOrCreateVisitorKey(): Promise<string> {
  const key = (await readVisitorKey()) ?? randomBytes(KEY_BYTES).toString("base64url");
  (await cookies()).set(COOKIE_NAME, key, {
    // Page scripts cannot read it, and other sites cannot send it with a form.
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: COOKIE_LIFETIME_SECONDS,
  });
  return key;
}
