import { expect, it } from "vitest";
import { readTestDatabaseUrl } from "./test-database-url";

it("accepts a database whose name ends in _test", () => {
  const url = "postgresql://localhost:5432/stillgood_test";
  expect(readTestDatabaseUrl({ TEST_DATABASE_URL: url })).toBe(url);
});

it("never falls back to the main database", () => {
  expect(() =>
    readTestDatabaseUrl({ DATABASE_URL: "postgresql://localhost/stillgood_test" }),
  ).toThrow("TEST_DATABASE_URL is not set");
});

it.each([
  "postgresql://user:hunter2@example.com/neondb",
  "postgresql://user:hunter2@example.com/neondb?options=_test",
])("refuses a database that is not for tests, without repeating the secret", (url) => {
  const readUrl = () => readTestDatabaseUrl({ TEST_DATABASE_URL: url });
  expect(readUrl).toThrow('ending in "_test"');
  expect(readUrl).not.toThrow("hunter2");
});
