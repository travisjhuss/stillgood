import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { readEmailConfig } from "./email-config";
import { resolveRecipient } from "./email-recipient";
import { LOCAL_EMAIL_FOLDER } from "./local-email-folder";

const RESEND_URL = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 10_000;

export type Email = { to: string; subject: string; text: string; html: string };

const config = readEmailConfig();

/** Says whether this address may get email right now. */
export function canReceiveEmail(address: string): boolean {
  return resolveRecipient(address, config.allowedRecipient) !== null;
}

/**
 * Sends one email, or saves it to a local folder when Resend is not set up.
 * Throws if it cannot be sent. Errors never include the address or the message.
 */
export async function sendEmail(email: Email): Promise<void> {
  const inbox = resolveRecipient(email.to, config.allowedRecipient);
  if (!inbox) throw new Error("Email not sent: this address is not allowed to get email yet.");

  if (config.delivery.method === "folder") return saveToFolder(email);

  const { apiKey, from } = config.delivery;
  const { subject, text, html } = email;
  // One web request is all this needs, so Resend's own library is not installed.
  const response = await fetch(RESEND_URL, {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: inbox, subject, text, html }),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) throw new Error(`Email not sent: Resend answered ${response.status}.`);
}

/** Writes the plain text version to a file, with the newest last when sorted by name. */
async function saveToFolder({ to, subject, text }: Email): Promise<void> {
  await mkdir(LOCAL_EMAIL_FOLDER, { recursive: true });
  const fileName = `${Date.now()}-${randomUUID()}.txt`;
  await writeFile(
    path.join(LOCAL_EMAIL_FOLDER, fileName),
    `To: ${to}\nSubject: ${subject}\n\n${text}\n`,
  );
}
