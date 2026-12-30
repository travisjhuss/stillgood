/** Resend's shared test address. It can only deliver to the Resend account's own email. */
const RESEND_TEST_DOMAIN = "@resend.dev";

export type EmailConfig = {
  /** Sends real email through Resend, or saves each message to a local folder. */
  delivery: { method: "resend"; apiKey: string; from: string } | { method: "folder" };
  /** The only inbox that may get email, or null when anyone may. */
  allowedRecipient: string | null;
};

/**
 * Reads the email settings and stops with a clear error if they cannot work,
 * so a wrong setting fails the build instead of losing people's emails.
 */
export function readEmailConfig(
  env: Record<string, string | undefined> = process.env,
): EmailConfig {
  const allowedRecipient = env.EMAIL_ALLOWED_RECIPIENT?.trim().toLowerCase() || null;

  if (!env.RESEND_API_KEY) {
    if (env.VERCEL) throw new Error("RESEND_API_KEY is not set, so no email can be sent.");
    return { delivery: { method: "folder" }, allowedRecipient };
  }
  if (!env.EMAIL_FROM) throw new Error("EMAIL_FROM is not set.");
  if (env.EMAIL_FROM.includes(RESEND_TEST_DOMAIN) && !allowedRecipient) {
    throw new Error("Set EMAIL_ALLOWED_RECIPIENT while EMAIL_FROM uses Resend's test address.");
  }

  return {
    delivery: { method: "resend", apiKey: env.RESEND_API_KEY, from: env.EMAIL_FROM },
    allowedRecipient,
  };
}
