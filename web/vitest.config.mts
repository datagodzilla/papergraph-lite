import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

const root = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  resolve: { alias: { "@": root } },
  test: {
    // SPEC-011 AC6: the existing unit tests run with metrics on. New tests that need them off pass the option.
    env: { NEXT_PUBLIC_TEST_SHOW_METRICS: "1" },
    include: ["tests/**/*.test.ts"],
    exclude: ["e2e/**", "node_modules/**", ".next/**", "out/**"],
  },
});
