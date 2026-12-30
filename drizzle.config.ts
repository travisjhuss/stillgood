import { defineConfig } from "drizzle-kit";
import { loadLocalEnv } from "./src/db/load-local-env";
import { readMigrationDatabaseUrl } from "./src/db/migration-database-url";

loadLocalEnv();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dbCredentials: { url: readMigrationDatabaseUrl() },
});
