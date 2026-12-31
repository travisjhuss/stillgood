import { expect, it } from "vitest";
import { readReturnPath } from "./return-path";

const CHECKOUT = "/checkout/0b0e1c9e-5a43-4a51-9f0e-3f1c2d4b5a69";

it("goes back to a checkout", () => {
  expect(readReturnPath(CHECKOUT)).toBe(CHECKOUT);
});

it.each([
  undefined,
  "",
  "https://evil.example",
  "//evil.example",
  `https://evil.example${CHECKOUT}`,
  `${CHECKOUT}@evil.example`,
  "/\\evil.example",
  "javascript:alert(1)",
  [CHECKOUT, "//evil.example"],
])("ignores %s", (value) => {
  expect(readReturnPath(value)).toBe("/sell");
});
