import { describe, expect, it } from "vitest";
import { readDatabaseUrl } from "./database-url";

describe("readDatabaseUrl", () => {
  it.each(["postgres://localhost/app", "postgresql://localhost/app"])(
    "accepts %s",
    (url) => {
      expect(readDatabaseUrl({ DATABASE_URL: url })).toBe(url);
    },
  );

  it("rejects a missing value", () => {
    expect(() => readDatabaseUrl({})).toThrow("DATABASE_URL is not set");
  });

  it("rejects another protocol without repeating the secret", () => {
    const readBadUrl = () =>
      readDatabaseUrl({ DATABASE_URL: "mysql://user:hunter2@localhost/app" });
    expect(readBadUrl).toThrow("must be a postgres://");
    expect(readBadUrl).not.toThrow("hunter2");
  });
});
