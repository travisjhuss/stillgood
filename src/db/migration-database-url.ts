import { readDatabaseUrl } from "./database-url";

/**
 * Returns the connection string for migrations. Neon advises a direct
 * connection for these, which Vercel provides as DATABASE_URL_UNPOOLED.
 * Everywhere else, the normal connection string is used.
 */
export function readMigrationDatabaseUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  return readDatabaseUrl({ DATABASE_URL: env.DATABASE_URL_UNPOOLED || env.DATABASE_URL });
}
