import { defineConfig, devices } from "@playwright/test";

const PORT = 3100;
const isCI = Boolean(process.env.CI);

// The two widths CLAUDE.md asks every page to be checked at.
const PHONE = { width: 320, height: 640 };
const DESKTOP = { width: 1280, height: 800 };

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 1 : 0,
  reporter: isCI ? [["github"], ["html", { open: "never" }]] : "list",
  use: { baseURL: `http://localhost:${PORT}`, trace: "on-first-retry" },
  projects: [
    { name: "phone-320", use: { ...devices["Desktop Chrome"], viewport: PHONE } },
    { name: "desktop-1280", use: { ...devices["Desktop Chrome"], viewport: DESKTOP } },
  ],
  // Tests the production build, so run `pnpm build` first.
  webServer: {
    command: `pnpm start --port ${PORT}`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
  },
});
