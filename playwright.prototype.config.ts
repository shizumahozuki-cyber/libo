import { defineConfig, devices } from "@playwright/test";

/**
 * Plays the Android prototype bundle in a phone-sized browser. It needs no server or database:
 * the prototype carries its own demo data. Set PW_CHROMIUM_PATH to use a preinstalled browser.
 */
export default defineConfig({
  testDir: "tests/prototype",
  globalSetup: "./tests/prototype/global-setup.ts",
  timeout: 60_000,
  workers: 2,
  fullyParallel: true,
  use: {
    baseURL: "http://localhost:4173",
    ...devices["Pixel 7"],
    // A phone somewhere else in the country, so check-ins go through the demo's "simulate being here" step.
    geolocation: { latitude: 10.3157, longitude: 123.8854 },
    permissions: ["geolocation"],
    // The map needs WebGL; test machines have no graphics card, so it is drawn in software.
    launchOptions: { args: ["--no-sandbox", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"], ...(process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}) },
    trace: "off",
    screenshot: "only-on-failure",
  },
  webServer: {
    command: "npx vite build --config prototype/vite.config.ts && npx vite preview --config prototype/vite.config.ts --port 4173 --strictPort",
    url: "http://localhost:4173",
    reuseExistingServer: !process.env.CI,
    timeout: 90_000,
  },
});
