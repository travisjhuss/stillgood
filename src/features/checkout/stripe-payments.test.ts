import Stripe from "stripe";
import { beforeEach, expect, it, vi } from "vitest";
import {
  describeStripeError,
  expireSession,
  openSession,
  readSession,
  refundPayment,
} from "./stripe-payments";

type Request = { method: string; path: string; body: URLSearchParams; key: string | null };
type Answer = { status?: number; body: object };

const { requests, answers } = vi.hoisted(() => ({
  requests: [] as Request[],
  answers: [] as Answer[],
}));

// Stripe's own library makes the requests, and only the network is replaced.
vi.mock("@/lib/stripe/stripe", async () => {
  const { default: StripeLibrary } = await import("stripe");
  const answer = async (url: string | URL | globalThis.Request, init?: RequestInit) => {
    const headers = new Headers(init?.headers);
    requests.push({
      method: init?.method ?? "GET",
      path: String(url).replace("https://api.stripe.com", ""),
      body: new URLSearchParams(String(init?.body ?? "")),
      key: headers.get("idempotency-key"),
    });
    const next = answers.shift();
    if (!next) throw new Error("The test has no answer for this request.");
    return new Response(JSON.stringify(next.body), { status: next.status ?? 200 });
  };
  const stripe = new StripeLibrary("only-for-tests", {
    httpClient: StripeLibrary.createFetchHttpClient(answer),
    maxNetworkRetries: 0,
  });
  return { getStripe: () => stripe };
});

const SESSION = {
  id: "cs_1",
  object: "checkout.session",
  client_secret: "secret",
  status: "open",
  payment_status: "unpaid",
  payment_intent: null,
  amount_total: 9600,
  currency: "usd",
};
const refusal = (code: string) => ({
  status: 400,
  body: { error: { type: "invalid_request_error", code, message: "Refused." } },
});
const listOf = (...data: object[]) => ({ body: { object: "list", data, has_more: false } });

beforeEach(() => {
  requests.length = 0;
  answers.length = 0;
});

it("opens a card-only session for the exact amounts, once per checkout", async () => {
  answers.push({ body: SESSION });
  const session = await openSession({
    checkoutId: "checkout-1",
    itemName: "Suede jacket",
    itemPriceCents: 8500,
    shippingCents: 1100,
    returnUrl: "http://localhost:3000/checkout/complete",
  });
  expect(session).toMatchObject({ sessionId: "cs_1", isPaid: false, amountCents: 9600 });

  const [request] = requests;
  expect(request).toMatchObject({
    method: "POST",
    path: "/v1/checkout/sessions",
    key: "session-checkout-1",
  });
  expect(Object.fromEntries(request?.body ?? [])).toMatchObject({
    ui_mode: "elements",
    mode: "payment",
    "allowed_payment_method_types[0]": "card",
    "line_items[0][price_data][unit_amount]": "8500",
    "line_items[1][price_data][unit_amount]": "1100",
    "payment_intent_data[transfer_group]": "checkout-1",
  });
  const lifetime = Number(request?.body.get("expires_at")) - Date.now() / 1000;
  expect(lifetime).toBeGreaterThan(30 * 60);
});

it("reads where a session ended when Stripe refuses to expire it", async () => {
  const paid = { ...SESSION, status: "complete", payment_status: "paid", payment_intent: "pi_1" };
  answers.push(refusal("resource_missing"), { body: paid });
  expect(await expireSession("cs_1")).toMatchObject({ isPaid: true, paymentId: "pi_1" });
});

it("passes the error on if the session is still open", async () => {
  answers.push(refusal("rate_limit"), { body: SESSION });
  await expect(expireSession("cs_1")).rejects.toThrow();
});

it("does not take an unknown status for a finished one", async () => {
  answers.push({ body: { ...SESSION, status: "something_new" } });
  expect((await readSession("cs_1")).status).toBe("open");
});

it("makes a full refund with the key of this try", async () => {
  answers.push(listOf(), { body: { id: "re_1", status: "succeeded" } });
  expect(await refundPayment("pi_1", "refund-1-1")).toBe("re_1");
  expect(requests[1]).toMatchObject({ method: "POST", path: "/v1/refunds", key: "refund-1-1" });
  // No amount means all of it.
  expect(Object.fromEntries(requests[1]?.body ?? [])).toEqual({ payment_intent: "pi_1" });
});

it("finds a refund that already worked instead of making a second one", async () => {
  answers.push(listOf({ id: "re_failed", status: "failed" }, { id: "re_ok", status: "pending" }));
  expect(await refundPayment("pi_1", "refund-1-2")).toBe("re_ok");
  expect(requests).toHaveLength(1);
});

it("reports a refund that fails right away, with a code and no details", async () => {
  answers.push(listOf(), {
    body: { id: "re_1", status: "failed", failure_reason: "lost_or_stolen_card" },
  });
  const error: unknown = await refundPayment("pi_1", "refund-1-1").catch((e: unknown) => e);
  expect(describeStripeError(error)).toBe("lost_or_stolen_card");
  expect(describeStripeError(new Stripe.errors.StripeConnectionError({ message: "buyer@x" }))).toBe(
    "StripeConnectionError",
  );
  expect(describeStripeError(new Error("buyer@example.com"))).toBe("unknown");
});
