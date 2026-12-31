import { expect, it } from "vitest";
import { buildEmail } from "./build-email";

it("shows text that looks like HTML as plain text", () => {
  const email = buildEmail("buyer@example.com", {
    subject: "Your order",
    paragraphs: ['You bought <img src=x onerror="alert(1)"> & more.'],
    link: { label: "View order", url: "https://example.com/orders/a?b=1&c=2" },
    footer: "Keep this email.",
  });
  expect(email.html).toContain("&lt;img src=x onerror=&quot;alert(1)&quot;&gt; &amp; more.");
  expect(email.html).toContain('href="https://example.com/orders/a?b=1&amp;c=2"');
  expect(email.html).not.toContain("<img");
  expect(email.text).toContain("https://example.com/orders/a?b=1&c=2");
});
