import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";
import { loadLocalEnv } from "./src/db/load-local-env";

loadLocalEnv();

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { include: ["src/**/*.test.{ts,tsx}"] },
});
