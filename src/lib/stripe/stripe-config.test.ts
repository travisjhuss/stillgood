import { describe, expect, it } from "vitest";
import { readStripeConfig } from "./stripe-config";

// Made up, and split so that secret scanners do not mistake them for real keys.
const KEY = "x".repeat(8);
const TEST_KEYS = {
  STRIPE_SECRET_KEY: `sk_${"test"}_${KEY}`,
  STRIPE_PUBLISHABLE_KEY: `pk_${"test"}_${KEY}`,
};
const LIVE_SECRET = `sk_${"live"}_${KEY}`;
const LIVE_RESTRICTED = `rk_${"live"}_${KEY}`;
const LIVE_PUBLISHABLE = `pk_${"live"}_${KEY}`;
const WEBHOOK_SECRET = `whsec_${KEY}`;

describe("live keys", () => {
  it.each([
    { name: "secret key", env: { ...TEST_KEYS, STRIPE_SECRET_KEY: LIVE_SECRET } },
    { name: "restricted key", env: { ...TEST_KEYS, STRIPE_SECRET_KEY: LIVE_RESTRICTED } },
    { name: "publishable key", env: { ...TEST_KEYS, STRIPE_PUBLISHABLE_KEY: LIVE_PUBLISHABLE } },
    { name: "key on its own", env: { STRIPE_SECRET_KEY: LIVE_SECRET } },
  ])("refuses a live $name everywhere, without repeating it", ({ env }) => {
    for (const place of [{}, { VERCEL: "1" }, { VERCEL: "1", VERCEL_ENV: "production" }]) {
      const read = () => readStripeConfig({ ...env, ...place });
      expect(read).toThrow("must be a test key");
      expect(read).not.toThrow(KEY);
    }
  });
});

it("accepts test keys, including restricted ones", () => {
  expect(readStripeConfig(TEST_KEYS)).toEqual({
    secretKey: TEST_KEYS.STRIPE_SECRET_KEY,
    publishableKey: TEST_KEYS.STRIPE_PUBLISHABLE_KEY,
    webhookSecret: null,
  });
  const restricted = { ...TEST_KEYS, STRIPE_SECRET_KEY: `rk_${"test"}_${KEY}` };
  expect(readStripeConfig(restricted)).not.toBeNull();
});

it("may be left out on a computer, but never on Vercel or by half", () => {
  expect(readStripeConfig({})).toBeNull();
  expect(readStripeConfig({ STRIPE_SECRET_KEY: "", STRIPE_PUBLISHABLE_KEY: "" })).toBeNull();
  expect(() => readStripeConfig({ VERCEL: "1" })).toThrow("Set both");
  expect(() =>
    readStripeConfig({ STRIPE_SECRET_KEY: TEST_KEYS.STRIPE_SECRET_KEY }),
  ).toThrow("Set both");
});

it("needs the webhook secret on the live site, but not on previews", () => {
  const preview = { ...TEST_KEYS, VERCEL: "1", VERCEL_ENV: "preview" };
  const production = { ...TEST_KEYS, VERCEL: "1", VERCEL_ENV: "production" };
  expect(readStripeConfig(preview)?.webhookSecret).toBeNull();
  expect(() => readStripeConfig(production)).toThrow("STRIPE_WEBHOOK_SECRET is not set");
  expect(
    readStripeConfig({ ...production, STRIPE_WEBHOOK_SECRET: WEBHOOK_SECRET })?.webhookSecret,
  ).toBe(WEBHOOK_SECRET);
});
