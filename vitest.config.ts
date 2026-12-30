import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { loadLocalEnv } from "./src/db/load-local-env";
import { readTestDatabaseUrl } from "./src/db/testing/test-database-url";

loadLocalEnv();

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    globalSetup: "./src/db/testing/prepare-test-database.ts",
    // Fixed values, so tests never use real accounts, secrets or the dev database.
    env: {
      DATABASE_URL: readTestDatabaseUrl(),
      BETTER_AUTH_SECRET: "only-for-tests-and-not-a-real-secret",
      EMAIL_ALLOWED_RECIPIENT: "seller@example.com",
      RESEND_API_KEY: "",
      BLOB_READ_WRITE_TOKEN: "",
      BLOB_STORE_ID: "",
    },
  },
});
