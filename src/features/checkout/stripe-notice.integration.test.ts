import { randomUUID } from "node:crypto";
import Stripe from "stripe";
import { afterAll, beforeEach, expect, it, vi } from "vitest";
import { GET as settleJob } from "@/app/api/jobs/settle-checkouts/route";
import { POST } from "@/app/api/stripe/webhook/route";
import { db, pool } from "@/db/client";
import { orders } from "@/db/schema";
import { emptyDatabase } from "@/db/testing/empty-database";
import { addTestItem, addTestStore } from "@/features/listings/testing/published-items";
import { startHold } from "./holds";
import {
  createGuest,
  passMinutes,
  reachPayment,
  readCheckout,
  readListing,
} from "./testing/buyers";

const SECRET = "only-for-tests";

const { stripe } = await vi.hoisted(async () => {
  const { createFakeStripe } = await import("./testing/fake-stripe");
  return { stripe: createFakeStripe() };
});

vi.mock("./stripe-payments", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...stripe.functions,
}));
vi.mock("@/lib/stripe/stripe", async () => {
  const { default: StripeLibrary } = await import("stripe");
  return {
    getStripe: () => new StripeLibrary("only-for-tests"),
    stripePublishableKey: "only-for-tests",
    stripeWebhookSecret: "only-for-tests",
  };
});
vi.mock("@/lib/app-url", () => ({ readAppUrl: () => "http://localhost:3000" }));
vi.mock("@/lib/email/send-email", () => ({ canReceiveEmail: () => false, sendEmail: vi.fn() }));

beforeEach(async () => {
  stripe.reset();
  vi.spyOn(console, "error").mockImplementation(() => {});
  await emptyDatabase();
});
afterAll(() => pool.end());

type NoticeOptions = { livemode?: boolean; secret?: string };

/** Sends a notice the way Stripe does, signed over its exact text. */
function sendNotice(type: string, object: object, options: NoticeOptions = {}) {
  const { livemode = false, secret = SECRET } = options;
  const payload = JSON.stringify({ id: "evt_1", object: "event", type, livemode, data: { object } });
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret });
  return post(payload, signature);
}

async function post(body: string, signature?: string): Promise<number> {
  const headers = signature ? { "stripe-signature": signature } : undefined;
  const url = "http://localhost/api/stripe/webhook";
  return (await POST(new Request(url, { method: "POST", body, headers }))).status;
}

/** Pays for a new item and returns Stripe's session, written the way a notice holds it. */
async function payForItem() {
  const store = await addTestStore("Notice Store");
  const item = await addTestItem(store.id);
  const paid = stripe.pay(await reachPayment(createGuest(), item.id));
  const session = {
    id: paid.sessionId,
    status: paid.status,
    payment_status: "paid",
    payment_intent: paid.paymentId,
    amount_total: paid.amountCents,
    currency: paid.currency,
  };
  return { itemId: item.id, sessionId: paid.sessionId, session };
}

const countOrders = async () => (await db.select().from(orders)).length;

it("makes one order when Stripe sends the same notice again", async () => {
  const { session } = await payForItem();
  const send = () => sendNotice("checkout.session.completed", session);
  expect(await Promise.all([send(), send(), send()])).toEqual([200, 200, 200]);
  expect(await send()).toBe(200);
  expect(await countOrders()).toBe(1);
});

it("refuses notices that are forged, changed, unsigned or from live mode", async () => {
  const { session } = await payForItem();
  const type = "checkout.session.completed";
  expect(await sendNotice(type, session, { secret: "a guess" })).toBe(400);
  expect(await sendNotice(type, session, { livemode: true })).toBe(400);
  const payload = JSON.stringify({ type, livemode: false, data: { object: session } });
  expect(await post(payload)).toBe(400);
  const signature = Stripe.webhooks.generateTestHeaderString({ payload, secret: SECRET });
  expect(await post(`${payload} `, signature)).toBe(400);
  expect(await countOrders()).toBe(0);
});

it("accepts notices it has no use for, so Stripe stops sending them", async () => {
  const { session } = await payForItem();
  const other = { ...session, id: "cs_from_another_app" };
  expect(await sendNotice("checkout.session.completed", other)).toBe(200);
  expect(await sendNotice("customer.created", { id: "cus_1" })).toBe(200);
  expect(await countOrders()).toBe(0);
});

// Local work, previews and the live site share one Stripe sandbox, so the live site also gets
// notices about checkouts that only exist in another database.
it("ignores paid checkouts and failed refunds from another environment", async () => {
  const { itemId, sessionId, session } = await payForItem();
  const before = [await readCheckout(sessionId), await readListing(itemId)];
  const elsewhere = {
    ...session,
    id: "cs_from_another_environment",
    payment_intent: "pi_from_another_environment",
    client_reference_id: randomUUID(),
  };

  expect(await sendNotice("checkout.session.completed", elsewhere)).toBe(200);
  const failedRefund = { id: "re_from_another_environment", failure_reason: "declined" };
  expect(await sendNotice("refund.failed", failedRefund)).toBe(200);

  expect(stripe.refundTries).toEqual([]);
  expect(await countOrders()).toBe(0);
  expect([await readCheckout(sessionId), await readListing(itemId)]).toEqual(before);
});

it("asks Stripe to send the notice again while a refund has not worked", async () => {
  const { itemId, session, sessionId } = await payForItem();
  await passMinutes(itemId, 10);
  await startHold(createGuest(), itemId);
  stripe.problems.refundsFail = true;
  expect(await sendNotice("checkout.session.completed", session)).toBe(500);
  expect((await readCheckout(sessionId)).status).toBe("refund_due");
});

it("notices when the bank sends a refund back", async () => {
  const { itemId, session, sessionId } = await payForItem();
  await passMinutes(itemId, 10);
  await startHold(createGuest(), itemId);
  await sendNotice("checkout.session.completed", session);
  const { refundId } = await readCheckout(sessionId);
  await sendNotice("refund.failed", { id: refundId, failure_reason: "declined" });
  expect(await readCheckout(sessionId)).toMatchObject({
    status: "refund_due",
    refundError: "declined",
  });
});

it("runs the daily job for the scheduler only", async () => {
  vi.stubEnv("CRON_SECRET", "only-for-tests-and-long-enough");
  const run = async (authorization: string) =>
    (await settleJob(new Request("http://localhost/api/jobs", { headers: { authorization } })))
      .status;
  expect(await run("Bearer a-guess")).toBe(401);
  expect(await run("Bearer only-for-tests-and-long-enough")).toBe(204);
  vi.unstubAllEnvs();
});
