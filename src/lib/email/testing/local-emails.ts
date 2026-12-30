import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { LOCAL_EMAIL_FOLDER } from "../local-email-folder";

const WAIT_MS = 5_000;
const POLL_MS = 100;

/** Returns every locally saved email to this address, oldest first. */
export async function readEmailsTo(address: string): Promise<string[]> {
  const fileNames = await readdir(LOCAL_EMAIL_FOLDER).catch(() => []);
  const emails = await Promise.all(
    fileNames.sort().map((fileName) => readFile(path.join(LOCAL_EMAIL_FOLDER, fileName), "utf8")),
  );
  return emails.filter((email) => email.startsWith(`To: ${address}\n`));
}

/** Waits for an email with this subject and returns its link. Emails are sent after the reply. */
export async function waitForEmailLink(address: string, subject: string): Promise<string> {
  const deadline = Date.now() + WAIT_MS;
  while (Date.now() < deadline) {
    const matches = (await readEmailsTo(address)).filter((email) =>
      email.includes(`Subject: ${subject}\n`),
    );
    const link = matches.at(-1)?.match(/https?:\/\/\S+/)?.[0];
    if (link) return link;
    await new Promise((resolve) => setTimeout(resolve, POLL_MS));
  }
  throw new Error(`No "${subject}" email arrived.`);
}
