import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { loadLocalEnv } from "./src/db/load-local-env";
import { readTestDatabaseUrl } from "./src/db/testing/test-database-url";

loadLocalEnv();

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          include: ["src/**/*.test.{ts,tsx}"],
          exclude: ["src/**/*.integration.test.ts"],
          sequence: { groupOrder: 0 },
        },
      },
      {
        extends: true,
        test: {
          name: "database",
          include: ["src/**/*.integration.test.ts"],
          // One file at a time, because they share a database and some start by emptying it.
          maxWorkers: 1,
          sequence: { groupOrder: 1 },
        },
      },
    ],
    globalSetup: "./src/db/testing/prepare-test-database.ts",
    // Fixed values, so tests never use real accounts, secrets or the dev database.
    env: {
      DATABASE_URL: readTestDatabaseUrl(),
      BETTER_AUTH_SECRET: "only-for-tests-and-not-a-real-secret",
      EMAIL_ALLOWED_RECIPIENT: "seller@example.com",
      RESEND_API_KEY: "",
      BLOB_READ_WRITE_TOKEN: "",
      BLOB_STORE_ID: "",
      STRIPE_SECRET_KEY: "",
      STRIPE_PUBLISHABLE_KEY: "",
      STRIPE_WEBHOOK_SECRET: "",
      CRON_SECRET: "",
    },
  },
});
