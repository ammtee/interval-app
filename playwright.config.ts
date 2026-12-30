import { defineConfig } from "@playwright/test";

const port = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  // The service worker would answer before a test's own replies. offline.spec.ts turns it on.
  use: { baseURL: `http://localhost:${port}`, serviceWorkers: "block" },
  // The three widths every screen has to hold up at.
  projects: [
    { name: "360", use: { viewport: { width: 360, height: 800 } } },
    { name: "412", use: { viewport: { width: 412, height: 892 } } },
    { name: "1280", use: { viewport: { width: 1280, height: 800 } } },
  ],
  // With E2E_RUNNING=1, a server that is already on that port is used, to repeat one test quickly.
  webServer: process.env.E2E_RUNNING ? undefined : {
    command: `npm run build && npm run start -- -p ${port}`,
    port,
    // Sample titles, so no test needs an account or touches the real list.
    env: { INTERVAL_SAMPLE: "1" },
    timeout: 180_000,
  },
});
