import { getCurrentUser } from "@/features/accounts/current-user";
import type { Buyer } from "./holds";
import { getOrCreateVisitorKey, readVisitorKey } from "./visitor-key";

/** Returns who is at the checkout, or null if this browser never started one. */
export async function readBuyer(): Promise<Buyer | null> {
  const [visitorKey, account] = await Promise.all([readVisitorKey(), getCurrentUser()]);
  return visitorKey ? { visitorKey, account } : null;
}

/** Returns who is starting a checkout. Only works in a server action, because it sets a cookie. */
export async function startAsBuyer(): Promise<Buyer> {
  return { visitorKey: await getOrCreateVisitorKey(), account: await getCurrentUser() };
}
