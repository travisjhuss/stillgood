import { randomUUID } from "node:crypto";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { db, pool } from "@/db/client";
import { checkouts, holdCooldowns, listings, orders } from "@/db/schema";
import { emptyDatabase } from "@/db/testing/empty-database";
import { addTestItem, addTestStore } from "@/features/listings/testing/published-items";
import { findOrderByToken } from "@/features/orders/order-queries";
import { finishCheckout } from "./finish-checkout";
import { startHold } from "./holds";
import { findPaymentResult } from "./payment-result";
import { refundCheckout, reopenFailedRefund } from "./refund-checkout";
import { settleAllCheckouts, settleEndedCheckouts, settleSession } from "./settle-checkouts";
import {
  createGuest,
  openPaymentForm,
  passMinutes,
  reachPayment,
  readCheckout,
  readListing,
} from "./testing/buyers";

const { stripe, sendEmail } = await vi.hoisted(async () => {
  const { createFakeStripe } = await import("./testing/fake-stripe");
  return { stripe: createFakeStripe(), sendEmail: vi.fn<(email: { text: string }) => Promise<void>>(async () => {}) };
});

vi.mock("./stripe-payments", async (importOriginal) => ({
  ...(await importOriginal<object>()),
  ...stripe.functions,
}));
vi.mock("@/lib/stripe/stripe", () => ({ stripePublishableKey: "only-for-tests" }));
vi.mock("@/lib/email/send-email", () => ({ canReceiveEmail: () => true, sendEmail }));
vi.mock("@/lib/app-url", () => ({ readAppUrl: () => "http://localhost:3000" }));

const NO_DETAILS = { email: null, shipToName: null, shipToStreet: null, shipToZip: null };

beforeEach(async () => {
  stripe.reset();
  sendEmail.mockClear();
  vi.spyOn(console, "error").mockImplementation(() => {});
  await emptyDatabase();
});
afterAll(() => pool.end());

async function addItem(changes: Partial<typeof listings.$inferInsert> = {}) {
  // Store names are unique, and some tests need two.
  const store = await addTestStore(`Store ${randomUUID().slice(0, 8)}`);
  return addTestItem(store.id, { priceCents: 8500, packageWeightOz: 20, ...changes });
}

const readOrders = () => db.select().from(orders);
/** Lets the pause between two tries of a refund pass. */
const passRefundPause = () =>
  db.update(checkouts).set({ refundTriedAt: sql`now() - interval '1 hour'` });

describe("a payment during the hold", () => {
  it("makes the order, sells the item and frees its featured position", async () => {
    const item = await addItem({ featuredPosition: 1 });
    const sessionId = await reachPayment(createGuest(), item.id);
    expect(await settleSession(stripe.pay(sessionId))).toMatchObject({ outcome: "ordered" });

    expect(await readOrders()).toMatchObject([
      {
        listingId: item.id,
        status: "paid",
        buyerEmail: "buyer@example.com",
        itemPriceCents: 8500,
        shippingCents: 1100,
        feeCents: 0,
        shipToStreet: "200 Sample Avenue",
      },
    ]);
    expect(await readListing(item.id)).toMatchObject({
      status: "sold",
      featuredPosition: null,
      reservedBy: null,
      reservedUntil: null,
    });
    // The order has its own copy, so the checkout keeps none.
    expect(await readCheckout(sessionId)).toMatchObject({ status: "paid", ...NO_DETAILS });
    expect(await db.select().from(holdCooldowns)).toEqual([]);
  });

  it("charges the price from the database, whatever the browser sends", async () => {
    const item = await addItem();
    const sessionId = await reachPayment(createGuest(), item.id);
    expect(stripe.requests.get(sessionId)).toMatchObject({
      itemPriceCents: 8500,
      shippingCents: 1100,
    });
  });

  it("makes one order and one email from notices that repeat or arrive together", async () => {
    const item = await addItem();
    const paid = stripe.pay(await reachPayment(createGuest(), item.id));
    await Promise.all(Array.from({ length: 6 }, () => settleSession(paid)));
    await settleSession(paid);

    const [order, ...others] = await readOrders();
    expect(others).toEqual([]);
    expect(sendEmail).toHaveBeenCalledTimes(1);
    expect(sendEmail.mock.calls[0]?.[0].text).toContain(`/orders/${order?.accessToken}`);
    expect(stripe.refunds.size).toBe(0);
  });

  it("keeps the order when the email fails", async () => {
    sendEmail.mockRejectedValueOnce(new Error("Email is down."));
    const item = await addItem();
    await settleSession(stripe.pay(await reachPayment(createGuest(), item.id)));
    expect(await readOrders()).toHaveLength(1);
  });

  it("does nothing for a session that is unpaid or not ours", async () => {
    const item = await addItem();
    const sessionId = await reachPayment(createGuest(), item.id);
    const session = await stripe.functions.readSession(sessionId);
    expect(await finishCheckout(session)).toEqual({ outcome: "unpaid" });
    expect(await finishCheckout({ ...session, sessionId: "cs_other" })).toEqual({
      outcome: "unknown",
    });
    expect(await readOrders()).toEqual([]);
  });

  it.each([{ amountCents: 1 }, { currency: "eur" }])("refunds a wrong amount: %o", async (wrong) => {
    const item = await addItem();
    const paid = stripe.pay(await reachPayment(createGuest(), item.id), wrong);
    expect(await settleSession(paid)).toMatchObject({ outcome: "refunded" });
    expect(await readOrders()).toEqual([]);
  });

  it("refunds a payment that skipped the server's check of the buyer", async () => {
    const item = await addItem();
    const buyer = createGuest();
    await startHold(buyer, item.id);
    const paid = stripe.pay(await openPaymentForm(buyer, item.id));
    expect(await settleSession(paid)).toMatchObject({ outcome: "refunded" });
    expect(await readOrders()).toEqual([]);
  });
});

describe("a payment after the hold", () => {
  it("still makes the order if the item is free", async () => {
    const item = await addItem();
    const paid = stripe.pay(await reachPayment(createGuest(), item.id));
    await passMinutes(item.id, 11);
    expect(await settleSession(paid)).toMatchObject({ outcome: "ordered" });
    expect((await readListing(item.id)).status).toBe("sold");
  });

  it("is refunded if someone else holds the item, and leaves their hold alone", async () => {
    const item = await addItem();
    const paid = stripe.pay(await reachPayment(createGuest(), item.id));
    await passMinutes(item.id, 10);
    const next = createGuest();
    await startHold(next, item.id);

    expect(await settleSession(paid)).toMatchObject({ outcome: "refunded" });
    expect(await readListing(item.id)).toMatchObject({
      status: "reserved",
      reservedBy: next.visitorKey,
    });
    expect(await readCheckout(paid.sessionId)).toMatchObject({
      status: "refunded",
      refundId: `re_${paid.paymentId}`,
      ...NO_DETAILS,
    });
  });

  it("is refunded if the item was sold, so two payments never make two orders", async () => {
    const item = await addItem();
    const late = stripe.pay(await reachPayment(createGuest(), item.id));
    await passMinutes(item.id, 10);
    const winner = stripe.pay(await reachPayment(createGuest(), item.id, "next@example.com"));

    await Promise.all([settleSession(winner), settleSession(late), settleSession(winner)]);
    expect(await readOrders()).toHaveLength(1);
    expect((await readOrders())[0]?.buyerEmail).toBe("next@example.com");
    expect([...stripe.refunds.keys()]).toEqual([late.paymentId]);
  });

  it.each(["draft", "removed"] as const)("is refunded if the item is now %s", async (status) => {
    const item = await addItem();
    const paid = stripe.pay(await reachPayment(createGuest(), item.id));
    await db
      .update(listings)
      .set({ status, reservedBy: null, reservedUntil: null })
      .where(eq(listings.id, item.id));
    expect(await settleSession(paid)).toMatchObject({ outcome: "refunded" });
  });
});

describe("closing sessions", () => {
  it("expires the session when the hold ends, and erases the buyer's details", async () => {
    const item = await addItem();
    const sessionId = await reachPayment(createGuest(), item.id);
    await settleEndedCheckouts(item.id);
    expect((await readCheckout(sessionId)).status).toBe("open");

    await passMinutes(item.id, 10);
    await settleEndedCheckouts(item.id);
    expect(() => stripe.pay(sessionId)).toThrow("cannot be paid");
    expect(await readCheckout(sessionId)).toMatchObject({ status: "closed", ...NO_DETAILS });
  });

  it("gives the item to a buyer who paid just in time, even without a notice", async () => {
    const item = await addItem();
    stripe.pay(await reachPayment(createGuest(), item.id));
    await passMinutes(item.id, 10);
    await settleEndedCheckouts(item.id);
    expect(await readOrders()).toHaveLength(1);
    expect(await startHold(createGuest(), item.id)).toEqual({
      outcome: "refused",
      reason: "unavailable",
    });
  });

  it("keeps the details while Stripe cannot be reached, and erases them on the next try", async () => {
    const item = await addItem();
    const sessionId = await reachPayment(createGuest(), item.id);
    await passMinutes(item.id, 10);
    stripe.problems.isDown = true;
    await settleEndedCheckouts(item.id);
    expect(await readCheckout(sessionId)).toMatchObject({
      status: "open",
      email: "buyer@example.com",
    });
    stripe.problems.isDown = false;
    await settleAllCheckouts();
    expect(await readCheckout(sessionId)).toMatchObject({ status: "closed", ...NO_DETAILS });
  });

  it("deletes waits that are over in the daily job, and keeps the others", async () => {
    const [ended, running] = [await addItem(), await addItem()];
    await reachPayment(createGuest(), ended.id);
    await reachPayment(createGuest(), running.id);
    await passMinutes(ended.id, 40);
    await settleAllCheckouts();
    expect(await db.select().from(holdCooldowns)).toMatchObject([{ listingId: running.id }]);
  });
});

describe("refunds", () => {
  /** Leaves a paid checkout whose item went to someone else. */
  async function payTooLate() {
    const item = await addItem();
    const paid = stripe.pay(await reachPayment(createGuest(), item.id));
    await passMinutes(item.id, 10);
    await startHold(createGuest(), item.id);
    return paid;
  }

  it("records a failure and tries again with a new key until it works", async () => {
    const paid = await payTooLate();
    stripe.problems.refundsFail = true;
    expect(await settleSession(paid)).toMatchObject({ outcome: "refund-due", refund: "failed" });
    const { id, ...failed } = await readCheckout(paid.sessionId);
    expect(failed).toMatchObject({
      status: "refund_due",
      refundAttempts: 1,
      refundError: "unknown",
      email: "buyer@example.com",
    });

    stripe.problems.refundsFail = false;
    // Too soon, so a repeated notice does not start a second try beside the first.
    expect(await refundCheckout(id)).toBe("waiting");
    await passRefundPause();
    await settleAllCheckouts();
    expect(await readCheckout(paid.sessionId)).toMatchObject({
      status: "refunded",
      refundError: null,
      email: null,
    });
    expect(stripe.refundTries).toEqual([`refund-${id}-1`, `refund-${id}-2`]);
  });

  it("sends the money back once, however many requests ask for it together", async () => {
    const paid = await payTooLate();
    await Promise.all(Array.from({ length: 6 }, () => settleSession(paid)));
    await passRefundPause();
    await settleAllCheckouts();
    expect(stripe.refundTries).toHaveLength(1);
    expect(stripe.refunds.size).toBe(1);
  });

  it("tries again after the bank sends a refund back", async () => {
    const paid = await payTooLate();
    await settleSession(paid);
    const { refundId } = await readCheckout(paid.sessionId);
    await reopenFailedRefund("re_other", "declined");
    expect((await readCheckout(paid.sessionId)).status).toBe("refunded");
    await reopenFailedRefund(refundId ?? "", "declined");
    expect(await readCheckout(paid.sessionId)).toMatchObject({
      status: "refund_due",
      refundId: null,
      refundError: "declined",
    });
    await passRefundPause();
    await settleAllCheckouts();
    expect((await readCheckout(paid.sessionId)).status).toBe("refunded");
  });
});

describe("seeing the result", () => {
  it("shows the order only to the browser that paid, even before Stripe's notice", async () => {
    const item = await addItem();
    const buyer = createGuest();
    const { sessionId } = stripe.pay(await reachPayment(buyer, item.id));
    expect(await findPaymentResult(createGuest().visitorKey, sessionId)).toEqual({
      result: "not-found",
    });
    expect(await findPaymentResult(null, sessionId)).toEqual({ result: "not-found" });
    expect(await readOrders()).toEqual([]);

    const result = await findPaymentResult(buyer.visitorKey, sessionId);
    const [order] = await readOrders();
    expect(result).toMatchObject({ result: "ordered", accessToken: order?.accessToken });
  });

  it("sends an unpaid buyer back, and says so when Stripe cannot be reached", async () => {
    const item = await addItem();
    const buyer = createGuest();
    const sessionId = await reachPayment(buyer, item.id);
    expect(await findPaymentResult(buyer.visitorKey, sessionId)).toMatchObject({
      result: "unpaid",
    });
    stripe.problems.isDown = true;
    expect(await findPaymentResult(buyer.visitorKey, sessionId)).toMatchObject({
      result: "confirming",
    });
  });

  it("opens an order with its private link only, without the address", async () => {
    const item = await addItem();
    await settleSession(stripe.pay(await reachPayment(createGuest(), item.id)));
    const [order] = await readOrders();
    if (!order) throw new Error("There is no order.");

    const seen = await findOrderByToken(order.accessToken);
    expect(seen).toMatchObject({ status: "paid", item: { name: item.name } });
    expect(JSON.stringify(seen)).not.toMatch(/buyer@example|Sample Avenue|Test Buyer/);
    expect(await findOrderByToken(order.id)).toBeNull();
    expect(await findOrderByToken("A".repeat(43))).toBeNull();
  });
});
