import { expect, it } from "vitest";
import { pickStoreOfTheWeek } from "./store-of-the-week";

const STORES = ["a", "b", "c"];

it("keeps one store for the whole week, then moves to the next", () => {
  const pick = (date: string) => pickStoreOfTheWeek(STORES, new Date(date));
  expect(pick("2026-01-05T00:00:00Z")).toBe("a");
  expect(pick("2026-01-11T23:59:59Z")).toBe("a");
  expect(pick("2026-01-12T00:00:00Z")).toBe("b");
  expect(pick("2026-01-26T00:00:00Z")).toBe("a");
  expect(pick("2026-01-04T00:00:00Z")).toBe("c");
});

it("picks nothing when no store is open", () => {
  expect(pickStoreOfTheWeek([], new Date())).toBeUndefined();
});
