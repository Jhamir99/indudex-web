import { defineConfig, devices } from "@playwright/test";

const port = 3100;
const baseURL = `http://localhost:${port}`;
// The API the site's own server asks (009's sources page): e2e/mock-api.mts. The browser's requests are answered by
// each spec's page.route instead.
const mockApiPort = 4100;
// RFC 8037's example Ed25519 key (appendix A.1), as BOT_SIGNING_KEY holds a key: e2e/about.spec.ts checks the key
// directory's signature with its public half. A published example, never a real key.
const TEST_SIGNING_KEY =
  "MC4CAQAwBQYDK2VwBCIEIJ1hsZ3v/VpguoRK9JLsLMREScVpezJpGXA7rAMcrn9g";

export default defineConfig({
  testDir: "./e2e",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  // Every screen must work on mobile, tablet and desktop. All three run on
  // Chromium so only one browser has to be installed.
  projects: [
    { name: "mobile", use: { ...devices["Pixel 7"] } },
    {
      name: "tablet",
      use: { ...devices["iPad Mini"], browserName: "chromium" },
    },
    { name: "desktop", use: { ...devices["Desktop Chrome"] } },
  ],
  // The mock API first: the site's build already asks it for the sources page.
  webServer: [
    {
      command: "node e2e/mock-api.mts",
      url: `http://localhost:${mockApiPort}/health`,
      env: { MOCK_API_PORT: String(mockApiPort) },
      reuseExistingServer: !process.env.CI,
    },
    {
      command: `pnpm build && pnpm start -p ${port}`,
      url: baseURL,
      env: {
        API_URL: `http://localhost:${mockApiPort}`,
        BOT_SIGNING_KEY: TEST_SIGNING_KEY,
      },
      reuseExistingServer: !process.env.CI,
      timeout: 180_000,
    },
  ],
});
