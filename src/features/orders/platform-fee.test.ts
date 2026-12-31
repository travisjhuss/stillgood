import { expect, it } from "vitest";
import { calculateFeeCents } from "./platform-fee";

it("takes no fee in version 1", () => {
  expect(calculateFeeCents(8500)).toBe(0);
});

it("stays in whole cents if a fee is added later", () => {
  expect(calculateFeeCents(8550, 5)).toBe(428);
});
