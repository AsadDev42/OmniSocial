import path from "node:path";
import { defineConfig } from "vitest/config";

// Tests run against the TypeScript sources. @wat/shared is aliased to its
// source so no build step is needed before running the suite.
export default defineConfig({
  resolve: {
    alias: {
      "@wat/shared": path.resolve(__dirname, "../../packages/shared/src/index.ts"),
    },
  },
  test: {
    include: ["tests/**/*.test.ts"],
    environment: "node",
    env: { LOG_LEVEL: "error" },
    coverage: {
      provider: "v8",
      include: ["src/whatsapp/**", "src/store/**", "src/ai/**"],
      // Phase 5 coverage gates on the critical modules. Thresholds were set
      // just below the measured 2026-11-04 baseline (whatsapp 64.6, store
      // 82.4, ai 68.4 percent statements) so the gate catches regressions
      // without pretending the suite covers more than it does.
      thresholds: {
        "src/whatsapp/**": { statements: 60, branches: 60, functions: 60, lines: 60 },
        "src/store/**": { statements: 78, branches: 65, functions: 78, lines: 78 },
        "src/ai/**": { statements: 64, branches: 62, functions: 72, lines: 64 },
      },
    },
  },
});
