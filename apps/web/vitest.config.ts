import { configDefaults, defineConfig, mergeConfig } from "vitest/config";
import viteConfig from "./vite.config";

// Separate from vite.config.ts (rather than a `test` block in there) so the
// PWA plugin's build-time globbing doesn't run during `vitest`, and so tests
// aren't accidentally forced into `vite build`'s asset pipeline.
export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: "jsdom",
      globals: true,
      setupFiles: ["./src/test/setup.ts"],
      // visual/ son specs de Playwright (pnpm test:visual), no de Vitest.
      exclude: [...configDefaults.exclude, "visual/**"],
      // Solo aplica con `pnpm test:coverage` (el `test` normal no mide nada).
      // Los umbrales quedan ~1.5 puntos por debajo de la línea base medida el
      // 2026-10-03 (statements/lines 86.5, branches 84.7, functions 74.5):
      // frenan una caída real sin fallar por ruido. Al subir la cobertura,
      // subí también estos números.
      coverage: {
        provider: "v8",
        thresholds: { statements: 85, branches: 83, functions: 73, lines: 85 },
      },
    },
  }),
);
