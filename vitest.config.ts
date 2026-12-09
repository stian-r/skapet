import { defineConfig } from "vitest/config";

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
    ],
  },
});
