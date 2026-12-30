import { expect, it } from "vitest";
import { hasPayoutsConnected } from "./payout-status";

it("is off unless the server setting is exactly true", () => {
  expect(hasPayoutsConnected({ TEST_PAYOUTS_CONNECTED: "true" })).toBe(true);
  for (const value of [undefined, "", "false", "1", "TRUE", " true"]) {
    expect(hasPayoutsConnected({ TEST_PAYOUTS_CONNECTED: value })).toBe(false);
  }
});

it("ignores a name that would be sent to browsers", () => {
  expect(hasPayoutsConnected({ NEXT_PUBLIC_TEST_PAYOUTS_CONNECTED: "true" })).toBe(false);
});
