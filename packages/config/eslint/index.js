// ESLint compartido (flat config). Cada package lo usa así:
//   import { juntada } from "@juntada/config/eslint";
//   export default juntada({ tsconfigRootDir: import.meta.dirname });
import js from "@eslint/js";
import { defineConfig } from "eslint/config";
import prettier from "eslint-config-prettier";
import boundaries from "eslint-plugin-boundaries";
import globals from "globals";
import tseslint from "typescript-eslint";

import { elementos, politicas } from "./limites.js";

export { elementos, politicas };

/**
 * @param {{ tsconfigRootDir?: string, rootPath?: string }} [opciones]
 * tsconfigRootDir: carpeta del package (para reglas con tipos).
 * rootPath: raíz del monorepo; por defecto la detecta el plugin.
 */
export function juntada({ tsconfigRootDir, rootPath } = {}) {
  return defineConfig(
    { ignores: ["**/dist/**", "**/coverage/**", "**/.turbo/**", "**/.next/**", "legacy/**"] },
    js.configs.recommended,
    tseslint.configs.strict,
    {
      languageOptions: {
        globals: { ...globals.node },
        parserOptions: tsconfigRootDir ? { tsconfigRootDir } : {},
      },
      rules: {
        "@typescript-eslint/no-explicit-any": "error",
        "@typescript-eslint/consistent-type-imports": "error",
      },
    },
    {
      plugins: { boundaries },
      settings: {
        "boundaries/elements": elementos,
        ...(rootPath ? { "boundaries/root-path": rootPath } : {}),
        // Los packages propios (@juntada/*) llegan por symlinks de pnpm: se
        // resuelven a su carpeta real para que los límites los vean.
        "boundaries/flag-as-external": { inNodeModules: false, outsideRootPath: true },
        "import/resolver": { typescript: { alwaysTryTypes: true } },
      },
      rules: {
        "boundaries/dependencies": [2, { default: "disallow", policies: politicas }],
      },
    },
    prettier,
  );
}
