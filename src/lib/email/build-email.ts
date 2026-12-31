import type { Email } from "./send-email";

type EmailContent = {
  subject: string;
  paragraphs: string[];
  link: { label: string; url: string };
  footer: string;
};

/** Writes the same message as plain text and as simple HTML. */
export function buildEmail(to: string, { subject, paragraphs, link, footer }: EmailContent): Email {
  const text = [...paragraphs, `${link.label}: ${link.url}`, footer].join("\n\n");
  const html = [
    '<div lang="en" style="font-family:sans-serif;font-size:16px;line-height:1.5;color:#111111">',
    ...paragraphs.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`),
    `<p><a href="${escapeHtml(link.url)}" style="color:#111111">${escapeHtml(link.label)}</a></p>`,
    `<p>${escapeHtml(footer)}</p>`,
    "</div>",
  ].join("");
  return { to, subject, text, html };
}

/** Emails can hold text that sellers wrote, such as an item's name, so none of it may act as HTML. */
function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}
