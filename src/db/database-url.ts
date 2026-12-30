const POSTGRES_PROTOCOLS = ["postgres:", "postgresql:"];

/**
 * Returns the Postgres connection string from the environment.
 * Throws a clear error if it is missing or malformed. The value is never
 * included in the message, because it contains a password.
 */
export function readDatabaseUrl(
  env: Record<string, string | undefined> = process.env,
): string {
  const value = env.DATABASE_URL;
  if (!value) {
    throw new Error("DATABASE_URL is not set. Copy .env.example to .env.local.");
  }
  if (!URL.canParse(value) || !POSTGRES_PROTOCOLS.includes(new URL(value).protocol)) {
    throw new Error("DATABASE_URL must be a postgres:// or postgresql:// URL.");
  }
  return value;
}
