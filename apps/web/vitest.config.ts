import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  // Los .tsx se transforman con el runtime JSX automático (tsconfig usa `preserve` para Next).
  oxc: { jsx: { runtime: "automatic" } },
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      include: [
        "src/stores/kitEditorStore.ts",
        "src/lib/kitSeeds.ts",
        "src/lib/kitPresentation.ts",
        "src/lib/servicios/designs.ts",
      ],
      thresholds: { lines: 70, statements: 70, functions: 70, branches: 70 },
    },
  },
});
