import type { Email } from "@/lib/email/send-email";

type EmailContent = {
  subject: string;
  paragraphs: string[];
  link: { label: string; url: string };
  footer: string;
};

/** How long the links in these emails work. The messages below say "1 hour". */
export const LINK_LIFETIME_SECONDS = 60 * 60;

/** Asks a new account holder to confirm their address. */
export function confirmAddressEmail(to: string, url: string): Email {
  return buildEmail(to, {
    subject: "Confirm your email for Stillgood",
    paragraphs: ["Confirm this address to finish your account and set up your store."],
    link: { label: "Confirm email", url },
    footer: "The link works for 1 hour. If you did not sign up, ignore this email.",
  });
}

/** Sends a link for choosing a new password. */
export function resetPasswordEmail(to: string, url: string): Email {
  return buildEmail(to, {
    subject: "Reset your Stillgood password",
    paragraphs: ["Use this link to choose a new password."],
    link: { label: "Choose a new password", url },
    footer: "The link works once, for 1 hour. If you did not ask for it, ignore this email.",
  });
}

/**
 * Tells someone that their address already has an account. The sign-up page
 * cannot say so, because that would show strangers who has an account.
 */
export function existingAccountEmail(to: string, signInUrl: string): Email {
  return buildEmail(to, {
    subject: "You already have a Stillgood account",
    paragraphs: ["Someone tried to sign up with this address, but it already has an account."],
    link: { label: "Sign in", url: signInUrl },
    footer: "If this was not you, ignore this email. Your account has not changed.",
  });
}

/** Writes the same message as plain text and as simple HTML. */
function buildEmail(to: string, { subject, paragraphs, link, footer }: EmailContent): Email {
  const text = [...paragraphs, `${link.label}: ${link.url}`, footer].join("\n\n");
  const html = [
    '<div lang="en" style="font-family:sans-serif;font-size:16px;line-height:1.5;color:#111111">',
    ...paragraphs.map((paragraph) => `<p>${paragraph}</p>`),
    `<p><a href="${escapeAttribute(link.url)}" style="color:#111111">${link.label}</a></p>`,
    `<p>${footer}</p>`,
    "</div>",
  ].join("");
  return { to, subject, text, html };
}

function escapeAttribute(value: string): string {
  return value.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
}
