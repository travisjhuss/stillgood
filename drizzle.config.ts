import { defineConfig } from "drizzle-kit";
import { readDatabaseUrl } from "./src/db/database-url";
import { loadLocalEnv } from "./src/db/load-local-env";

loadLocalEnv();

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema.ts",
  out: "./src/db/migrations",
  dbCredentials: { url: readDatabaseUrl() },
});
