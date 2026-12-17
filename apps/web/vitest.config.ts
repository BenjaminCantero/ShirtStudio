import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["src/**/*.test.ts"],
    coverage: {
      provider: "v8",
      include: ["src/stores/kitEditorStore.ts", "src/lib/kitSeeds.ts"],
      thresholds: { lines: 70, statements: 70, functions: 70, branches: 70 },
    },
  },
});
