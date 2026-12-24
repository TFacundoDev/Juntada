// Vitest compartido con los mínimos de cobertura del ADR 0022.
// Uso en un package:
//   import { configVitest } from "@juntada/config/vitest";
//   export default configVitest({ cobertura: "motor" });
import { defineConfig } from "vitest/config";

/** Mínimos que bloquean el CI (ADR 0022). */
export const umbrales = {
  motor: { lines: 90, branches: 90 },
  protocol: { lines: 80, branches: 80 },
  application: { lines: 80, branches: 80 },
  ninguno: undefined,
};

/** @param {{ cobertura?: keyof typeof umbrales }} [opciones] */
export function configVitest({ cobertura = "ninguno" } = {}) {
  return defineConfig({
    test: {
      include: ["src/**/*.test.ts", "src/**/*.test.tsx"],
      coverage: {
        provider: "v8",
        include: ["src/**"],
        exclude: ["src/**/__tests__/**", "src/**/*.test.*"],
        reporter: ["text", "lcov"],
        ...(umbrales[cobertura] ? { thresholds: umbrales[cobertura] } : {}),
      },
    },
  });
}
