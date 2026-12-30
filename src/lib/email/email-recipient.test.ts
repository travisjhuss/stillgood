import { expect, it } from "vitest";
import { resolveRecipient } from "./email-recipient";

const ALLOWED = "seller@example.com";

it.each(["seller@example.com", "Seller@Example.com", "seller+two@example.com"])(
  "delivers %s to the allowed inbox",
  (address) => expect(resolveRecipient(address, ALLOWED)).toBe(ALLOWED),
);

it.each([
  "buyer@example.com",
  "seller@example.org",
  "seller@example.com.evil.example",
  "buyer+seller@example.com",
  "+seller@example.com",
])("refuses %s", (address) => expect(resolveRecipient(address, ALLOWED)).toBeNull());

it("delivers to anyone once there is no limit", () => {
  expect(resolveRecipient("buyer@example.org", null)).toBe("buyer@example.org");
});
