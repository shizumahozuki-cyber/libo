import { defineConfig } from "vitest/config";
import path from "node:path";

const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? "postgresql://libo:libo@localhost:5432/libo_test?schema=public";

/** Integration tests: real services against a dedicated Postgres database (never the dev DB). */
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/support/server-only.ts") } },
  test: {
    include: ["tests/integration/**/*.test.ts"],
    environment: "node",
    globalSetup: ["tests/support/global-setup.ts"],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 60_000,
    env: { DATABASE_URL: TEST_DATABASE_URL, TEST_DATABASE_URL, AUTH_SECRET: "integration-test-secret-0123456789", NODE_ENV: "test", EMAIL_DRIVER: "dev", ANALYTICS_DRIVER: "db", LIBO_DEMO_MODE: "false" },
  },
});
