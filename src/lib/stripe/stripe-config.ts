/** Secret and restricted keys for Stripe's test mode and sandboxes. */
const TEST_SECRET_KEY_PATTERN = /^(sk|rk)_test_/;
const TEST_PUBLISHABLE_KEY_PATTERN = /^pk_test_/;
const WEBHOOK_SECRET_PATTERN = /^whsec_/;

export type StripeConfig = {
  secretKey: string;
  /** Meant to be public. The browser needs it to show Stripe's card fields. */
  publishableKey: string;
  /** Proves that a payment notice came from Stripe. Null where no notices arrive, such as previews. */
  webhookSecret: string | null;
};

/**
 * Reads the Stripe settings, or returns null on a computer without them. Stillgood is a demo
 * and must never take real money, so it accepts test keys only: a live key stops the build.
 * Errors never repeat a key.
 */
export function readStripeConfig(
  env: Record<string, string | undefined> = process.env,
): StripeConfig | null {
  const secretKey = env.STRIPE_SECRET_KEY || null;
  const publishableKey = env.STRIPE_PUBLISHABLE_KEY || null;
  const webhookSecret = env.STRIPE_WEBHOOK_SECRET || null;

  // Checked first, so a live key is refused even when another setting is missing.
  if (secretKey && !TEST_SECRET_KEY_PATTERN.test(secretKey)) {
    throw new Error("STRIPE_SECRET_KEY must be a test key, starting with sk_test_ or rk_test_.");
  }
  if (publishableKey && !TEST_PUBLISHABLE_KEY_PATTERN.test(publishableKey)) {
    throw new Error("STRIPE_PUBLISHABLE_KEY must be a test key, starting with pk_test_.");
  }
  if (webhookSecret && !WEBHOOK_SECRET_PATTERN.test(webhookSecret)) {
    throw new Error("STRIPE_WEBHOOK_SECRET must start with whsec_.");
  }

  if (!secretKey || !publishableKey) {
    if (env.VERCEL || secretKey || publishableKey) {
      throw new Error("Set both STRIPE_SECRET_KEY and STRIPE_PUBLISHABLE_KEY.");
    }
    return null;
  }
  // Without it, an order would be lost when a buyer closes the page right after paying.
  if (env.VERCEL_ENV === "production" && !webhookSecret) {
    throw new Error("STRIPE_WEBHOOK_SECRET is not set, so payment notices cannot be checked.");
  }
  return { secretKey, publishableKey, webhookSecret };
}
