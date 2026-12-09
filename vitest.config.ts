import { loadEnv } from "vite";
import { defineConfig } from "vitest/config";

// Leser .env lokalt. I CI kommer variablene fra miljøet.
const fileEnv = loadEnv("test", process.cwd(), "");
const testDatabaseUrl =
  process.env.TEST_DATABASE_URL ?? fileEnv.TEST_DATABASE_URL ?? "";
// Global-setup kjører i denne prosessen og trenger URL-en for å migrere.
process.env.TEST_DATABASE_URL = testDatabaseUrl;

// Egen konfig uten React Router-pluginen: testene kjører rene moduler, ikke appen.
export default defineConfig({
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    projects: [
      {
        extends: true,
        test: {
          name: "unit",
          environment: "node",
          include: ["app/**/*.test.ts"],
          exclude: ["app/**/*.integration.test.ts"],
        },
      },
      {
        extends: true,
        test: {
          name: "integration",
          environment: "node",
          include: ["app/**/*.integration.test.ts"],
          sequence: { groupOrder: 1 },
          env: {
            ...fileEnv,
            TEST_DATABASE_URL: testDatabaseUrl,
            DATABASE_URL: testDatabaseUrl,
          },
          globalSetup: ["test/global-setup.ts"],
          setupFiles: ["test/reset-db.ts"],
          // Alle testene deler én database, og kjører i én prosess med én tilkoblingspool.
          fileParallelism: false,
          isolate: false,
          // Første TCP-tilkobling i en ny Node-prosess kan ta over 10 sekunder på
          // maskiner med enkelte sikkerhetsprogrammer. Gjelder bare første tilkobling.
          hookTimeout: 30_000,
        },
      },
    ],
  },
});
