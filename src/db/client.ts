import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import { readDatabaseUrl } from "./database-url";
import * as schema from "./schema";

/** Shared connection pool. Exported so scripts and tests can close it. */
export const pool = new Pool({ connectionString: readDatabaseUrl() });

/** Drizzle client for all queries. Use it on the server only. */
export const db = drizzle(pool, { schema });
