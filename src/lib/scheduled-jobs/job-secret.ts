import { createHash, timingSafeEqual } from "node:crypto";

const MIN_SECRET_LENGTH = 16;

/**
 * Reads the secret Vercel sends with each scheduled job, or null where no jobs run. The live
 * site must have one, or its daily job would silently never work.
 */
export function readJobSecret(
  env: Record<string, string | undefined> = process.env,
): string | null {
  const secret = env.CRON_SECRET || null;
  if (secret && secret.length < MIN_SECRET_LENGTH) {
    throw new Error(`CRON_SECRET must have at least ${MIN_SECRET_LENGTH} characters.`);
  }
  if (!secret && env.VERCEL_ENV === "production") {
    throw new Error("CRON_SECRET is not set, so the daily job cannot run.");
  }
  return secret;
}

/** Says whether a request comes from Vercel's scheduler. Without a secret, none does. */
export function isJobRequest(request: Request, secret = readJobSecret()): boolean {
  if (!secret) return false;
  const digest = (text: string) => createHash("sha256").update(text).digest();
  // Takes the same time for any guess, so the time does not give the secret away.
  return timingSafeEqual(
    digest(request.headers.get("authorization") ?? ""),
    digest(`Bearer ${secret}`),
  );
}
