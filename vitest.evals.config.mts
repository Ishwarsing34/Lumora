import path from "node:path";
import { defineConfig } from "vitest/config";

process.loadEnvFile(".env");

// Measurements, not tests: they need the agent service and take longer.
export default defineConfig({
  resolve: { tsconfigPaths: true },
  test: {
    environment: "node",
    include: ["evals/**/*.eval.ts"],
    alias: {
      "server-only": path.resolve(import.meta.dirname, "tests/stubs/empty.ts"),
    },
  },
});
