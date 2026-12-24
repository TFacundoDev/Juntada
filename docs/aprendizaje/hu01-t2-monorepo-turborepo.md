# HU-01 · T2 — Monorepo con pnpm, Turborepo y `packages/config`

## 1. En una frase

El repo pasa a ser un **monorepo** (un solo repositorio con muchos paquetes) con herramientas compartidas: TypeScript estricto, ESLint que **prohíbe imports entre partes que no deben conocerse**, Prettier, Vitest con mínimos de cobertura y un control antes de cada commit.

## 2. Dónde encaja

- Historia **HU-01 · E1** (base del monorepo), tarea **T2** 🎓. Viene después de T1 (archivar `legacy/`) y antes de T3 (CI).
- Capa: infraestructura de desarrollo. No hay código de producto todavía.
- ADRs: **0004** (pnpm + Turborepo), **0021** (features en la web), **0022** (tests y cobertura). Reglas de dependencia: `docs/arquitectura/estructura.md`.

## 3. Arquitectura

```mermaid
flowchart TB
  subgraph raiz["Raíz del repo"]
    WS["pnpm-workspace.yaml<br/>(qué carpetas son paquetes)"]:::nuevo
    TJ["turbo.json<br/>(tareas y caché)"]:::nuevo
    PJ["package.json<br/>(scripts + lint-staged)"]:::nuevo
    HU[".husky/pre-commit"]:::nuevo
  end
  subgraph config["packages/config (@juntada/config)"]:::nuevo
    TS["tsconfig/base.json<br/>tsconfig/library.json"]
    ES["eslint/index.js<br/>eslint/limites.js"]
    PR["prettier/index.js"]
    VI["vitest/index.js<br/>(umbrales ADR 0022)"]
  end
  FUT["apps/* y packages/* futuros<br/>(web, api, realtime, engines, games…)"]
  WS --> FUT
  TJ --> FUT
  FUT -- "extienden / importan" --> config
  HU -- "corre" --> PJ
  classDef nuevo fill:#d1fae5,stroke:#059669
```

## 4. Flujo: qué pasa cuando corrés las tareas

```mermaid
sequenceDiagram
  actor Facu
  participant pnpm
  participant Turbo as Turborepo
  participant Pkg as Cada paquete
  participant Cache as Caché (.turbo)
  Facu->>pnpm: pnpm turbo run lint typecheck test
  pnpm->>Turbo: lee turbo.json
  Turbo->>Turbo: arma el grafo (dependsOn: ^build)
  loop por cada paquete y tarea
    Turbo->>Cache: ¿ya corrió con estos mismos archivos?
    alt sí (hit)
      Cache-->>Turbo: devuelve la salida guardada
    else no (miss)
      Turbo->>Pkg: corre el script (eslint / tsc / vitest)
      Pkg-->>Turbo: resultado
      Turbo->>Cache: guarda
    end
  end
  Turbo-->>Facu: resumen (Tasks: N successful)
```

## 5. Conceptos nuevos

- **Workspace de pnpm** (grupo de paquetes que se instalan juntos): `pnpm-workspace.yaml` dice que `apps/*`, `packages/*`, `packages/engines/*` y `packages/games/*` son paquetes. Uno usa a otro con `"@juntada/config": "workspace:*"` (versión local, sin publicar).
- **Symlink** (acceso directo a una carpeta): pnpm pone `node_modules/@juntada/config` apuntando a `packages/config`.
- **Turborepo** (orquestador de tareas): corre `lint`, `typecheck`, `test`, `build` en todos los paquetes en el orden correcto y en paralelo.
- **Grafo de tareas**: `"dependsOn": ["^build"]` significa "antes de esta tarea, hacé el `build` de los paquetes de los que dependo" (el `^` = mis dependencias).
- **Caché de tareas**: si los archivos de un paquete no cambiaron, Turbo no vuelve a correr la tarea; devuelve la salida guardada. `outputs` dice qué carpetas guardar (ej. `dist/**`).
- **Flat config de ESLint** (config como un array de objetos en `eslint.config.js`): cada objeto suma reglas. La nuestra la arma la función `juntada()`.
- **eslint-plugin-boundaries** (límites entre carpetas): clasifica cada carpeta en un *elemento* (`engine`, `game`, `web-feature`…) y solo deja pasar imports que una *política* permite. Ej.: un `game` puede importar el `engine` con el **mismo** `juego` capturado: `captured: { juego: "{{ from.element.captured.juego }}" }`.
- **Umbral de cobertura** (porcentaje mínimo de líneas/ramas que los tests ejecutan): `configVitest({ cobertura: "motor" })` exige 90 % de líneas y ramas.
- **Husky + lint-staged** (ganchos de git): antes de cada commit corre ESLint y Prettier solo sobre los archivos que cambiaste.

## 6. Archivos para leer, en orden

1. `pnpm-workspace.yaml` — qué es un paquete.
2. `turbo.json` — las tareas y el `^build`.
3. `package.json` (raíz) — scripts y lint-staged.
4. `packages/config/package.json` — `exports`: qué partes de la config se pueden importar.
5. `packages/config/tsconfig/base.json` — opciones estrictas (ej. `noUncheckedIndexedAccess`: `arr[0]` puede ser `undefined`).
6. `packages/config/eslint/limites.js` — **lo más importante**: la tabla de `estructura.md` escrita como código.
7. `packages/config/eslint/index.js` — cómo se arma el ESLint compartido.
8. `packages/config/src/__tests__/limites.test.ts` y `fixtures/limites/` — un mini-monorepo falso con imports buenos y malos que prueba las reglas.
9. `packages/config/vitest/index.js` — umbrales del ADR 0022.

## 7. Decisiones tomadas

- **TypeScript 6.0 y no 7:** `typescript-eslint` todavía no soporta TS 7 (pide `<6.1`).
- **`eslint-plugin-boundaries`** (el ADR 0021 lo nombraba como opción) en vez de las reglas de import de Turborepo: deja capturar el nombre del juego y comparar, que es justo "un juego nunca importa otro".
- **Dependencia extra: `eslint-import-resolver-typescript`.** Sin ella, los imports por nombre (`@juntada/engine-x`) no se resolvían y el plugin no los veía: un motor podía importar otro motor por nombre sin error. Se agregó un test que lo prueba.
- **`flag-as-external: { inNodeModules: false }`:** como pnpm usa symlinks, nuestros paquetes se resuelven a su carpeta real y cuentan como locales; las librerías de npm siguen sin chequearse.
- **Cualquiera puede importar `config`** (para su `eslint.config.js` y `vitest.config.js`).
- **Pendiente de lint (se revisa en code review):** "engines → protocol *solo tipos*" y "web importa juegos *solo con import diferido*".
- **Prettier no toca `docs/`, `.claude/` ni `*.md`:** formatearlos cambiaba 120 archivos ajenos a la tarea.
- `packageManager: pnpm@10.28.0` ya está (Turbo lo necesita); `.nvmrc` y `engines` quedan para T4.

## 8. Cómo probarlo

```bash
pnpm install
pnpm turbo run lint typecheck test   # Tasks: 3 successful
pnpm turbo run lint typecheck test   # otra vez: ">>> FULL TURBO" (todo desde caché)
pnpm format:check                    # All matched files use Prettier code style!
```

Para ver un límite en acción, abrí `packages/config/src/__tests__/fixtures/limites/packages/games/tateti/src/malo.ts`: importa el motor de *truco* desde el juego *tateti*, y el test espera exactamente un error.

## 9. Autoevaluación

1. ¿Qué significa el `^` en `"dependsOn": ["^build"]`?
   <details><summary>Respuesta</summary>Que primero se haga el <code>build</code> de los paquetes de los que este depende, no el suyo propio.</details>
2. ¿Por qué hizo falta un resolver de TypeScript para que funcionen los límites?
   <details><summary>Respuesta</summary>Porque sin resolver el import <code>@juntada/engine-truco</code> el plugin no sabe a qué carpeta apunta y no lo puede clasificar; entonces no lo bloquea.</details>
3. Si `games/tateti` importa `engines/tateti`, ¿qué política lo permite?
   <details><summary>Respuesta</summary>La de <code>game</code> que permite <code>engine</code> con el mismo <code>juego</code> capturado.</details>
4. ¿Qué pasa la segunda vez que corrés las tareas sin cambiar nada?
   <details><summary>Respuesta</summary>Turbo encuentra todo en caché y no vuelve a ejecutar nada.</details>

## 10. Para profundizar

- Turborepo — https://turborepo.com/docs/crafting-your-repository/configuring-tasks
- pnpm workspaces — https://pnpm.io/workspaces
- eslint-plugin-boundaries — https://www.jsboundaries.dev/docs/quick-start/
