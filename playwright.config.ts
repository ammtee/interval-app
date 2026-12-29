import { defineConfig } from "@playwright/test";

const port = 3100;

export default defineConfig({
  testDir: "e2e",
  fullyParallel: true,
  use: { baseURL: `http://localhost:${port}` },
  // The three widths every screen has to hold up at.
  projects: [
    { name: "360", use: { viewport: { width: 360, height: 800 } } },
    { name: "412", use: { viewport: { width: 412, height: 892 } } },
    { name: "1280", use: { viewport: { width: 1280, height: 800 } } },
  ],
  webServer: {
    command: `npm run build && npm run start -- -p ${port}`,
    port,
    timeout: 180_000,
  },
});
