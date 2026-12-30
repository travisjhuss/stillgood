import { drizzle } from "drizzle-orm/node-postgres";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { Pool } from "pg";
import { loadLocalEnv } from "../load-local-env";
import { readTestDatabaseUrl } from "./test-database-url";

const MIGRATIONS_FOLDER = "./src/db/migrations";

/**
 * Brings the test database up to date and empties every table. Vitest and
 * Playwright both run this once before their tests.
 */
export default async function prepareTestDatabase(): Promise<void> {
  loadLocalEnv();
  const pool = new Pool({ connectionString: readTestDatabaseUrl() });

  try {
    await migrate(drizzle(pool), { migrationsFolder: MIGRATIONS_FOLDER });
    // Drizzle keeps its own list of migrations in another schema, so this leaves it alone.
    const { rows } = await pool.query<{ tables: string | null }>(
      "select string_agg(quote_ident(tablename), ', ') as tables from pg_tables where schemaname = 'public'",
    );
    if (rows[0]?.tables) await pool.query(`truncate ${rows[0].tables} cascade`);
  } finally {
    await pool.end();
  }
}
