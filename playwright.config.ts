import { defineConfig } from "@playwright/test";
export default defineConfig({
  testDir: "./tests",
  testMatch: "*.spec.ts",
  fullyParallel: false,
  workers: 1,
  forbidOnly: !!process.env.CI,
  retries: 0,
  use: {
    baseURL: "http://127.0.0.1:3127",
    trace: "retain-on-failure",
    viewport: { width: 1440, height: 1000 },
  },
  webServer: {
    command: "python -m http.server 3127 --bind 127.0.0.1 --directory out",
    url: "http://127.0.0.1:3127",
    reuseExistingServer: false,
    timeout: 120000,
  },
});
