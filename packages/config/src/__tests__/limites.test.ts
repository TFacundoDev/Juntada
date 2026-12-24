import { fileURLToPath } from "node:url";
import path from "node:path";
import { ESLint } from "eslint";
import { mkdirSync, rmSync, symlinkSync } from "node:fs";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

import { juntada } from "../../eslint/index.js";

// Un mini-monorepo de mentira con imports buenos y malos.
const raiz = fileURLToPath(new URL("./fixtures/limites", import.meta.url));

const eslint = new ESLint({
  cwd: raiz,
  overrideConfigFile: true,
  overrideConfig: juntada({ rootPath: raiz }),
  ignore: false,
});

// pnpm enlaza los packages del workspace con symlinks en node_modules.
// Se arma lo mismo acá para probar imports por nombre (@juntada/…).
const modulos = path.join(raiz, "node_modules");
beforeAll(() => {
  rmSync(modulos, { recursive: true, force: true });
  mkdirSync(path.join(modulos, "@juntada"), { recursive: true });
  symlinkSync(
    path.join(raiz, "packages/engines/truco"),
    path.join(modulos, "@juntada/engine-truco"),
    "dir",
  );
});
afterAll(() => rmSync(modulos, { recursive: true, force: true }));

async function erroresDeLimites(archivo: string): Promise<string[]> {
  const [resultado] = await eslint.lintFiles([path.join(raiz, archivo)]);
  return (resultado?.messages ?? [])
    .filter((m) => m.ruleId === "boundaries/dependencies")
    .map((m) => m.message);
}

describe("límites entre packages (docs/arquitectura/estructura.md)", () => {
  it.each([
    ["un motor importa protocol", "packages/engines/tateti/src/index.ts"],
    ["un juego importa su propio motor", "packages/games/tateti/src/index.ts"],
    ["un motor usa la config compartida", "packages/engines/tateti/vitest.config.ts"],
    ["una feature importa el index.ts de otra", "apps/web/src/features/salas/bien.ts"],
  ])("permite: %s", async (_caso, archivo) => {
    expect(await erroresDeLimites(archivo)).toEqual([]);
  });

  it.each([
    ["un motor importa otro motor", "packages/engines/tateti/src/malo.ts"],
    [
      "un motor importa otro motor por nombre de paquete",
      "packages/engines/tateti/src/malo-por-paquete.ts",
    ],
    ["un juego importa el motor de otro juego", "packages/games/tateti/src/malo.ts"],
    ["una feature importa el interior de otra", "apps/web/src/features/salas/malo.ts"],
    ["la api importa un motor", "apps/api/src/malo.ts"],
    ["un juego importa otro juego", "packages/games/tateti/src/malo-otro-juego.ts"],
    ["una app importa otra app", "apps/realtime/src/malo.ts"],
  ])("prohíbe: %s", async (_caso, archivo) => {
    expect(await erroresDeLimites(archivo)).toHaveLength(1);
  });
});
