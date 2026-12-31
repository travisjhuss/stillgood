import Stripe from "stripe";
import { readStripeConfig } from "./stripe-config";

const REQUEST_TIMEOUT_MS = 10_000;
/** The library repeats a request that failed on the network, with the same idempotency key. */
const NETWORK_RETRIES = 2;

const config = readStripeConfig();

/** The key the browser uses to show Stripe's card fields, or null where Stripe is not set up. */
export const stripePublishableKey = config?.publishableKey ?? null;

/** The secret that signs Stripe's notices, or null where none arrive. */
export const stripeWebhookSecret = config?.webhookSecret ?? null;

const client =
  config &&
  new Stripe(config.secretKey, {
    timeout: REQUEST_TIMEOUT_MS,
    maxNetworkRetries: NETWORK_RETRIES,
  });

/** Returns the connection to Stripe. Use it on the server only. */
export function getStripe(): Stripe {
  if (!client) throw new Error("Stripe is not set up. See .env.example.");
  return client;
}
