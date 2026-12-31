import { expect, it } from "vitest";
import { findShippingCents } from "./shipping-price";

it.each([
  { ounces: 1, cents: 950 },
  { ounces: 16, cents: 950 },
  { ounces: 17, cents: 1100 },
  { ounces: 32, cents: 1100 },
  { ounces: 33, cents: 1500 },
  { ounces: 80, cents: 1500 },
  { ounces: 81, cents: 1800 },
  { ounces: 160, cents: 1800 },
  { ounces: 161, cents: 2700 },
  { ounces: 320, cents: 2700 },
])("charges $cents cents for $ounces ounces", ({ ounces, cents }) => {
  expect(findShippingCents(ounces)).toBe(cents);
});

it("has no price for a package over the limit", () => {
  expect(findShippingCents(321)).toBeNull();
});
