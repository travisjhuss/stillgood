import { describe, expect, it } from "vitest";
import { formatPrice, parsePriceCents, toPriceText } from "./price";

describe("parsePriceCents", () => {
  it.each([
    ["85", 8500],
    ["$85", 8500],
    ["85.5", 8550],
    ["19.99", 1999],
    ["1.10", 110],
    ["1,250.05", 125005],
    [" 0.29 ", 29],
  ])("reads %s as exact cents", (text, cents) => {
    expect(parsePriceCents(text)).toBe(cents);
  });

  it.each(["", "abc", "-5", "1.999", "1e3", "12,50", "NaN", "5 dollars"])("refuses %j", (text) => {
    expect(parsePriceCents(text)).toBeNull();
  });
});

it("shows prices without needless cents", () => {
  expect(formatPrice(8500)).toBe("$85");
  expect(formatPrice(8505)).toBe("$85.05");
  expect(formatPrice(125050)).toBe("$1,250.50");
});

it("gives back the same cents after a trip through the form", () => {
  for (const cents of [100, 110, 1999, 8550, 1_000_000]) {
    expect(parsePriceCents(toPriceText(cents))).toBe(cents);
  }
});
