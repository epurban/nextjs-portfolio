import { defineConfig, devices } from "@playwright/test";

const port = Number(process.env.E2E_PORT ?? 3210);
/** Set to test a server that is already running, or a deployment, instead of building one. */
const externalURL = process.env.E2E_BASE_URL;

export default defineConfig({
  testDir: "tests/e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  workers: 4,
  reporter: "list",
  use: {
    baseURL: externalURL ?? `http://localhost:${port}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
    { name: "mobile", use: { ...devices["Pixel 7"] } },
  ],
  webServer: externalURL
    ? undefined
    : {
        // The production build: image optimization, preloads and static rendering differ in `next dev`.
        command: `pnpm build && pnpm exec next start --port ${port}`,
        port,
        // Never reuse a server: one left running by another checkout would pass these tests for the wrong code.
        reuseExistingServer: false,
        timeout: 180_000,
      },
});
