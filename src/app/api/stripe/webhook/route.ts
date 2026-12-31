import { handleNotice, verifyNotice } from "@/features/checkout/stripe-notice";

const answer = (status: number) => new Response(null, { status });

/** Receives Stripe's notices. Any status but 200 makes Stripe send the notice again later. */
export async function POST(request: Request): Promise<Response> {
  // The signature covers the exact text, so it is checked before anything reads the JSON.
  const notice = verifyNotice(await request.text(), request.headers.get("stripe-signature"));
  if (!notice) return answer(400);
  // The keys are test keys, so this cannot happen. Refused anyway: this app never takes real money.
  if (notice.livemode) return answer(400);

  return answer((await handleNotice(notice)) ? 200 : 500);
}
