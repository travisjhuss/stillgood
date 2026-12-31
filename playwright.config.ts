import { defineConfig, devices } from "@playwright/test";
import { loadLocalEnv } from "./src/db/load-local-env";
import { readTestDatabaseUrl } from "./src/db/testing/test-database-url";

loadLocalEnv();
// Some tests add stores and items straight to the database. This runs before they load,
// so they can only ever reach the test database, never the one in .env.local.
process.env.DATABASE_URL = readTestDatabaseUrl();

const PORT = 3100;
const APP_URL = `http://localhost:${PORT}`;
const isCI = Boolean(process.env.CI);
// `pnpm test:stripe` pays in the real Stripe sandbox with the keys in .env.local. Everything
// else runs without keys, so CI needs no secrets.
const usesStripe = process.env.TEST_WITH_STRIPE === "true";
const REAL_STRIPE_TESTS = "**/stripe-sandbox.spec.ts";

// The two widths CLAUDE.md asks every page to be checked at.
const PHONE = { width: 320, height: 640 };
const DESKTOP = { width: 1280, height: 800 };

export default defineConfig({
  testDir: "./e2e",
  testMatch: usesStripe ? REAL_STRIPE_TESTS : undefined,
  testIgnore: usesStripe ? undefined : REAL_STRIPE_TESTS,
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  globalSetup: "./src/db/testing/prepare-test-database.ts",
  // A control that never appears fails the test quickly, and names what is missing.
  use: { baseURL: APP_URL, trace: "on-first-retry", actionTimeout: 10_000 },
  projects: [
    { name: "phone-320", use: { ...devices["Desktop Chrome"], viewport: PHONE } },
    { name: "desktop-1280", use: { ...devices["Desktop Chrome"], viewport: DESKTOP } },
  ],
  // Tests the production build, so run `pnpm build` first.
  webServer: {
    command: `pnpm start --port ${PORT}`,
    // A page that needs no database: Playwright waits for it before globalSetup makes the tables.
    url: `${APP_URL}/design`,
    reuseExistingServer: false,
    // Fixed values, so tests never use real accounts, secrets or the dev database.
    env: {
      APP_URL,
      DATABASE_URL: readTestDatabaseUrl(),
      BETTER_AUTH_SECRET: "only-for-tests-and-not-a-real-secret",
      EMAIL_ALLOWED_RECIPIENT: "seller@example.com",
      RESEND_API_KEY: "",
      BLOB_READ_WRITE_TOKEN: "",
      BLOB_STORE_ID: "",
      STRIPE_SECRET_KEY: (usesStripe && process.env.STRIPE_SECRET_KEY) || "",
      STRIPE_PUBLISHABLE_KEY: (usesStripe && process.env.STRIPE_PUBLISHABLE_KEY) || "",
      STRIPE_WEBHOOK_SECRET: "",
      CRON_SECRET: "",
      TEST_PAYOUTS_CONNECTED: "true",
    },
  },
});
