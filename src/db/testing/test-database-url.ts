import { readDatabaseUrl } from "../database-url";

const TEST_DATABASE_SUFFIX = "_test";

/**
 * Returns the connection string for the test database. Tests delete every row,
 * so this throws unless the database name ends in `_test`. That way a wrong
 * setting can never empty the development or production database.
 */
export function readTestDatabaseUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  if (!env.TEST_DATABASE_URL) {
    throw new Error("TEST_DATABASE_URL is not set. See \"Run the tests\" in the README.");
  }
  const url = readDatabaseUrl({ DATABASE_URL: env.TEST_DATABASE_URL });
  if (!new URL(url).pathname.endsWith(TEST_DATABASE_SUFFIX)) {
    throw new Error(`TEST_DATABASE_URL must name a database ending in "${TEST_DATABASE_SUFFIX}".`);
  }
  return url;
}
