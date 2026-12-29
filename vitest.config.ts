import { defineConfig } from "vitest/config";
import path from "node:path";

/** Unit tests: pure game engines, no database. */
export default defineConfig({
  resolve: { alias: { "@": path.resolve(__dirname, "src"), "server-only": path.resolve(__dirname, "tests/support/server-only.ts") } },
  test: { include: ["tests/unit/**/*.test.ts"], environment: "node" },
});
