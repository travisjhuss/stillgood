import { expect, it } from "vitest";
import { readMigrationDatabaseUrl } from "./migration-database-url";

const POOLED = "postgresql://pooled.example/app";
const DIRECT = "postgresql://direct.example/app";

it("prefers the direct connection", () => {
  const env = { DATABASE_URL: POOLED, DATABASE_URL_UNPOOLED: DIRECT };
  expect(readMigrationDatabaseUrl(env)).toBe(DIRECT);
});

it("uses the normal connection when there is no direct one", () => {
  expect(readMigrationDatabaseUrl({ DATABASE_URL: POOLED })).toBe(POOLED);
});
