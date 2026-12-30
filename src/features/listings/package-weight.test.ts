import { expect, it } from "vitest";
import { poundsToOunces, toPoundsText } from "./package-weight";

it("turns pounds into whole ounces", () => {
  expect(poundsToOunces(3)).toBe(48);
  expect(poundsToOunces(2.5)).toBe(40);
  expect(poundsToOunces(0.01)).toBe(1);
});

it("keeps the same weight each time a listing is opened and saved", () => {
  for (let ounces = 1; ounces <= 70 * 16; ounces += 1) {
    expect(poundsToOunces(Number(toPoundsText(ounces)))).toBe(ounces);
  }
});
