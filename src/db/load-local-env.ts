import { existsSync } from "node:fs";

const LOCAL_ENV_FILE = ".env.local";

/**
 * Loads `.env.local` for tools that run outside Next.js, which loads it itself.
 * Variables already set, such as those in CI, take priority over the file.
 */
export function loadLocalEnv(): void {
  if (existsSync(LOCAL_ENV_FILE)) {
    process.loadEnvFile(LOCAL_ENV_FILE);
  }
}
