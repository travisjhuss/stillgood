import { headers } from "next/headers";
import { cache } from "react";
import { auth } from "@/lib/auth";

export type CurrentUser = { id: string; username: string; email: string };

/**
 * Returns the signed-in person, or null. Every page and action that needs an
 * account must call this on the server. Cached, so one page load asks once.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const session = await auth.api.getSession({ headers: await headers() });
  // Sign-in already requires a confirmed email. Checked again in case that setting changes.
  if (!session?.user.emailVerified) return null;

  const { id, name, displayUsername, email } = session.user;
  return { id, username: displayUsername ?? name, email };
});
