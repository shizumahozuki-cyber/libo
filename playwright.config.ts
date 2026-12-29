import { defineConfig, devices } from "@playwright/test";

/**
 * E2E journeys run against a real dev server and the seeded demo database.
 * global-setup re-seeds first, so runs are deterministic. Set PW_CHROMIUM_PATH to use a preinstalled browser.
 */
export default defineConfig({
  testDir: "tests/e2e",
  timeout: 90_000,
  // Each journey uses its own explorer, so they can run side by side.
  fullyParallel: true,
  workers: 2,
  retries: 0,
  globalSetup: "./tests/e2e/global-setup.ts",
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:3000",
    ...devices["iPhone 13"],
    browserName: "chromium", // the iPhone preset defaults to WebKit; we emulate the viewport in Chromium
    // --no-sandbox only matters when CI/containers run as root; the rest draws the WebGL map without a graphics card.
    launchOptions: { args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}) },
    trace: "off",
  },
  webServer: { command: "npm run dev", url: "http://localhost:3000/api/meta", reuseExistingServer: true, timeout: 120_000 },
});
