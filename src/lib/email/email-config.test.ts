import { expect, it } from "vitest";
import { readEmailConfig } from "./email-config";

const RESEND = {
  RESEND_API_KEY: "test-key",
  EMAIL_FROM: "Stillgood <onboarding@resend.dev>",
  EMAIL_ALLOWED_RECIPIENT: "Seller@Example.com",
};

it("saves email to a folder when there is no Resend key", () => {
  expect(readEmailConfig({}).delivery).toEqual({ method: "folder" });
});

it("uses Resend when there is a key", () => {
  expect(readEmailConfig(RESEND)).toEqual({
    delivery: { method: "resend", apiKey: "test-key", from: RESEND.EMAIL_FROM },
    allowedRecipient: "seller@example.com",
  });
});

it("refuses to run on Vercel without a key", () => {
  expect(() => readEmailConfig({ VERCEL: "1" })).toThrow("RESEND_API_KEY");
});

it("requires the one-inbox limit while the sender is Resend's test address", () => {
  expect(() => readEmailConfig({ ...RESEND, EMAIL_ALLOWED_RECIPIENT: "" })).toThrow(
    "EMAIL_ALLOWED_RECIPIENT",
  );
  const ownDomain = { ...RESEND, EMAIL_ALLOWED_RECIPIENT: "", EMAIL_FROM: "hi@stillgood.example" };
  expect(readEmailConfig(ownDomain).allowedRecipient).toBeNull();
});
