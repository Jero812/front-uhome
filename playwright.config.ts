import { defineConfig, devices } from "@playwright/test";

import { getBaseUrl, loadE2EEnv } from "./e2e/helpers/env";

loadE2EEnv();

const baseURL = getBaseUrl();
const usesExternalBaseUrl = Boolean(process.env.E2E_BASE_URL);
const serverApiUrl =
  process.env.E2E_API_URL || process.env.NEXT_PUBLIC_API_URL || "";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: false,
  workers: 1,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  timeout: 60_000,
  expect: {
    timeout: 15_000,
  },
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    locale: "es-CO",
    trace: "on-first-retry",
    screenshot: "only-on-failure",
    video: "retain-on-failure",
  },
  projects: [
    {
      name: "chromium",
      use: { ...devices["Desktop Chrome"] },
    },
  ],
  webServer: usesExternalBaseUrl
    ? undefined
    : {
        command: "npm run dev -- --hostname localhost --port 3000",
        url: `${baseURL}/login`,
        reuseExistingServer: !process.env.CI,
        timeout: 120_000,
        env: {
          ...process.env,
          ...(serverApiUrl ? { NEXT_PUBLIC_API_URL: serverApiUrl } : {}),
        },
      },
});
