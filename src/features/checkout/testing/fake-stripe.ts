import type * as StripePayments from "../stripe-payments";

type Session = StripePayments.SessionState;

/**
 * Stands in for Stripe in tests of our own rules. It keeps the parts of Stripe's behavior the
 * rules depend on: a session is paid once, only an open one expires, and nothing is refunded
 * twice. stripe-payments.test.ts checks the real requests.
 */
export function createFakeStripe() {
  const sessions = new Map<string, Session>();
  const requests = new Map<string, StripePayments.SessionRequest>();
  const refunds = new Map<string, string>();
  const problems = { isDown: false, refundsFail: false };
  const refundTries: string[] = [];

  const find = (sessionId: string): Session => {
    if (problems.isDown) throw new Error("Stripe cannot be reached.");
    const session = sessions.get(sessionId);
    if (!session) throw new Error(`No session ${sessionId}.`);
    return session;
  };
  const change = (sessionId: string, changes: Partial<Session>): Session => {
    const session = { ...find(sessionId), ...changes };
    sessions.set(sessionId, session);
    return session;
  };

  return {
    problems,
    requests,
    refunds,
    refundTries,
    reset() {
      for (const records of [sessions, requests, refunds]) records.clear();
      refundTries.length = 0;
      problems.isDown = false;
      problems.refundsFail = false;
    },
    /** Pays the way a buyer's browser does. Stripe refuses once a session has expired. */
    pay(sessionId: string, changes: Partial<Session> = {}): Session {
      if (find(sessionId).status !== "open") throw new Error("This session cannot be paid.");
      const paid = { status: "complete", isPaid: true, paymentId: `pi_${sessionId}` } as const;
      return change(sessionId, { ...paid, ...changes });
    },
    /** The functions that replace the ones in stripe-payments.ts. */
    functions: {
      openSession: async (request: StripePayments.SessionRequest) => {
        if (problems.isDown) throw new Error("Stripe cannot be reached.");
        const sessionId = `cs_${request.checkoutId}`;
        requests.set(sessionId, request);
        const session: Session = sessions.get(sessionId) ?? {
          sessionId,
          clientSecret: `${sessionId}_secret`,
          status: "open",
          isPaid: false,
          paymentId: null,
          amountCents: request.itemPriceCents + request.shippingCents,
          currency: "usd",
        };
        sessions.set(sessionId, session);
        return session;
      },
      readSession: async (sessionId: string) => find(sessionId),
      expireSession: async (sessionId: string) =>
        find(sessionId).status === "open"
          ? change(sessionId, { status: "expired" })
          : find(sessionId),
      refundPayment: async (paymentId: string, tryKey: string) => {
        refundTries.push(tryKey);
        if (problems.refundsFail) throw new Error("The refund failed.");
        const refundId = refunds.get(paymentId) ?? `re_${paymentId}`;
        refunds.set(paymentId, refundId);
        return refundId;
      },
    } satisfies Partial<typeof StripePayments>,
  };
}
