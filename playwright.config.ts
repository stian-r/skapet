import { defineConfig, devices } from "@playwright/test";
import { ownerStorageState } from "./e2e/fixtures";

const port = 5181;
const baseURL = `http://localhost:${port}`;

export default defineConfig({
  testDir: "./e2e",
  globalSetup: "./e2e/global-setup.ts",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  reporter: process.env.CI ? "github" : "list",
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [
    {
      name: "oppsett",
      testMatch: /.*\.setup\.ts/,
      use: { ...devices["Pixel 7"] },
    },
    {
      name: "mobil",
      dependencies: ["oppsett"],
      use: { ...devices["Pixel 7"], storageState: ownerStorageState },
    },
  ],
  webServer: {
    // Playwright starter webServer før globalSetup, så databasen må migreres her.
    // globalSetup tømmer den etterpå.
    command: "pnpm exec drizzle-kit migrate && pnpm build && pnpm start",
    url: baseURL,
    // Aldri gjenbruk en server som kjører: den kan peke på dev-databasen.
    reuseExistingServer: false,
    env: {
      PORT: String(port),
      DATABASE_URL: process.env.TEST_DATABASE_URL ?? "",
      BETTER_AUTH_URL: baseURL,
    },
  },
});
