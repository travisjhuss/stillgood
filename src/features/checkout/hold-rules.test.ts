import { expect, it } from "vitest";
import { formatTimeLeft, formatWait } from "./hold-rules";

it("shows the time left as minutes and seconds", () => {
  expect(formatTimeLeft(582)).toBe("9:42");
  expect(formatTimeLeft(118.9)).toBe("1:58");
  expect(formatTimeLeft(5)).toBe("0:05");
  expect(formatTimeLeft(-3)).toBe("0:00");
});

it("rounds a wait up to whole minutes", () => {
  expect(formatWait(1800)).toBe("30 minutes");
  expect(formatWait(1621)).toBe("28 minutes");
  expect(formatWait(20)).toBe("1 minute");
});
