type Environment = Record<string, string | undefined>;

/**
 * Says whether sellers count as having payouts connected, which publishing needs.
 *
 * Test only. Stripe arrives in milestone 6, so until then a server setting stands
 * in for it. It is off unless set to exactly "true", and it has no NEXT_PUBLIC_
 * prefix, so no page, form or request can read or change it. It covers every
 * store, which is safe only while sign-ups are limited to one inbox. Milestone 6
 * replaces this with a check of the store's own Stripe account.
 */
export function hasPayoutsConnected(env: Environment = process.env): boolean {
  return env.TEST_PAYOUTS_CONNECTED === "true";
}
