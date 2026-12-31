import { settleAllCheckouts } from "@/features/checkout/settle-checkouts";
import { isJobRequest } from "@/lib/scheduled-jobs/job-secret";

/**
 * Closes abandoned checkouts, erases their details and retries failed refunds. Vercel calls
 * it once a day (see vercel.json).
 */
export async function GET(request: Request): Promise<Response> {
  if (!isJobRequest(request)) return new Response(null, { status: 401 });
  await settleAllCheckouts();
  return new Response(null, { status: 204 });
}
