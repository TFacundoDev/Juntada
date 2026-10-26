# Progreso de la migración de Juntada

> **Regla permanente:** Claude Code no hace `push` ni abre PR sin que el dueño lo pida en esa sesión. Commits en español con el formato de `.claude/skills/CLAUDE.md`, autor el dueño, sin menciones a Claude. Un ítem en `[~]` con la anotación "listo, falta push y PR" espera tu autorización.
>
> **Cómo se usa:** al terminar una sesión, marcá el ítem como `[~]` (rama lista, o PR abierto si autorizaste el push); cuando el PR esté mergeado a `staging`, pasalo a `[x]`. Completá fecha, rama y PR en las notas y sumá una fila al registro de sesiones. Si un ítem queda a medias, dejalo sin tachar y anotá qué falta. El detalle de cada ítem está en `docs/PLAN_MIGRACION.md`.

**Leyenda:** `[ ]` pendiente · `[~]` en curso, rama lista sin push, o PR abierto sin mergear · `[x]` terminado y mergeado a `staging` · **[PLAN]** pide plan previo · **[MANUAL]** lo hace el dueño

**Modo de ejecución** (ver sección 6b del plan): `DIRECTO` = sin orquestador · `SDD-LITE` = Gentle AI con tasks, apply, verify y archive · `SDD-COMPLETO` = Gentle AI con las ocho fases (cambio en `openspec/changes/`)

**Próximo ítem:** A1.2 (cuando A1.1 esté mergeado)

---

## Pendiente del dueño

> Lo que depende de vos para que la migración avance. Claude Code anota acá cada cosa nueva al terminar una sesión, y la tacha la sesión siguiente (o vos) cuando se resuelve. **Revisá esta lista antes de abrir una sesión nueva.**

- [x] Copiar `PLAN_MIGRACION.md` y `PROGRESO_MIGRACION.md` a `docs/` y subirlos a `staging` (hecho en `b17a5f4`).
- [x] A0.1: autorizar el push de `migracion/a0-1-linea-base` y el PR contra `staging`; después revisarlo y mergearlo (PR #114, mergeado en `e4318f5`).
- [x] A0.2: autorizar el push de `migracion/a0-2-mover-apps` y el PR contra `staging`; después revisarlo y mergearlo (PR #115, mergeado en `c08f2f1`).
- [x] **A0.3 (bloquea el CI):** cambiar a mano en `.github/workflows/ci.yml` los filtros de paquete (hecho por el dueño en `392604b`, junto con los dos comentarios de `frontend/dist` que quedaron de A0.2).
- [x] A0.3: autorizar el push de `migracion/a0-3-renombrar-paquetes` y el PR contra `staging`; después revisarlo y mergearlo (PR #116, mergeado en `647b316`).
- [x] A0.4: autorizar el push de `migracion/a0-4-mover-tests` y el PR contra `staging`; después revisarlo y mergearlo (PR #117, mergeado en `193575e`).
- [ ] A1.1: autorizar el push de `migracion/a1-1-protocol` y el PR contra `staging`; después revisarlo y mergearlo.
- [ ] A0.4 (opcional, solo comentarios; se junta con el próximo cambio del workflow): en `.github/workflows/ci.yml`, líneas 63, 64 y 71, `e2e/` → `tests/e2e/`. La sesión de la nube no puede modificar workflows.
- [x] A0.5 **[MANUAL]** (26/10/2026, el dueño confirmó que staging funciona): con A0.4 mergeado, revisar en el panel de Render los comandos de build e inicio, hacer el deploy de `staging` y la prueba manual (login, crear grupo, jugar una ronda, recargar en medio de la partida).
- [x] A0.2: revisar en el panel de Render que el build y el inicio no apunten a `backend/` o `frontend/` (el repo solo usa `pnpm build:frontend` y `pnpm start`, que siguen funcionando). Se confirma del todo en A0.5.
- [ ] **Antes de empezar A2:** correr en tu máquina `pnpm test:visual` (sin regenerar capturas) y `pnpm test:e2e`, y anotar el resultado en la línea base.
- [ ] Decisiones abiertas antes de A2: D-02 (nombres de paquetes) y D-03 (`rayado-libre-scoring` usa `tutifruti-words`).

---

## Línea base (completar en A0.1)

Medida el 26/10/2026 sobre `staging` en `6f20f28` (posterior a `146adcf`), en el contenedor de Claude Code en la nube (Node 22.22.0, pnpm 11.1.2).

| Compuerta                                                    | Resultado                                                                                                                              | Duración          |
| ------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------- |
| `pnpm install --frozen-lockfile`                             | OK                                                                                                                                     | 4 s               |
| `pnpm lint`                                                  | OK, 0 warnings                                                                                                                         | 11 s              |
| `pnpm format:check`                                          | OK                                                                                                                                     | 9 s               |
| typecheck web                                                | OK                                                                                                                                     | 10 s              |
| typecheck paquetes (`pnpm typecheck:packages`)               | OK                                                                                                                                     | 2 s               |
| typecheck servidor                                           | OK                                                                                                                                     | 3 s               |
| `pnpm build:frontend`                                        | OK                                                                                                                                     | 6 s               |
| tests servidor                                               | OK, 555/555 (cobertura: 96,19% líneas / 81,43% ramas / 89,02% funciones)                                                               | 22 s (cob.: 25 s) |
| tests web                                                    | OK, 1321/1321                                                                                                                          | 73 s              |
| **cantidad de tests** (servidor / web / paquetes / visuales) | **555 tests en 44 archivos / 1321 en 186 / 148 en 19 / 50 casos en 1 archivo**                                                         | —                 |
| tests paquetes                                               | OK, 148/148                                                                                                                            | 2 s               |
| `pnpm test:visual`                                           | 50/50 fallan **por entorno** (ver abajo); no se regeneraron capturas                                                                   | 47 s              |
| `pnpm test:e2e` (local)                                      | No corrido: el contenedor no tiene servidor de Postgres. Queda para el dueño (21 tests en 13 archivos, según `playwright test --list`) | —                 |
| **CI completo en GitHub**                                    | Verde (run #455 sobre `6f20f28`)                                                                                                       | 4 min 37 s        |
| **`pnpm verify`** (todo lo obligatorio encadenado)           | OK, reproduce los números de arriba                                                                                                    | 131 s             |

Tests que ya fallaban o se saltaban antes de empezar: ninguno en las compuertas obligatorias (0 fallados, 0 saltados). Los 50 visuales fallan solo en el contenedor de la nube: sin `PW_CHROMIUM_PATH` no encuentran el Chromium que pide Playwright 1.62.1; con el Chromium del contenedor difieren ~1% de píxeles (renderizado de fuentes, como advierte `playwright.visual.config.ts`). La línea base válida de los visuales es la de la máquina del dueño.

---

## FASE A. Estructura de carpetas

### A0. Preparación y mudanza de las apps

- [x] **A0.1** Línea base y script `verify` · `DIRECTO` — 26/10/2026, rama `migracion/a0-1-linea-base`, PR #114 (mergeado en `e4318f5`).
- [x] **A0.2** Mover `backend` → `apps/server` y `frontend` → `apps/web` **[PLAN]** · `SDD-LITE` — 26/10/2026, rama `migracion/a0-2-mover-apps`. PR #115 (mergeado en `c08f2f1`). Sin Gentle AI en la sesión de la nube: las fases tasks/apply/verify/archive las hizo Claude Code en orden, sin sub-agentes.
- [x] **A0.3** Renombrar paquetes a `@juntada/server` y `@juntada/web` · `DIRECTO` — 26/10/2026, rama `migracion/a0-3-renombrar-paquetes`. `ci.yml` actualizado a mano por el dueño (`392604b`). PR #116 (mergeado en `647b316`). Los nombres de los scripts raíz (`build:frontend`, `dev:backend`, `dev:frontend`) se mantienen: Render usa `build:frontend`.
- [x] **A0.4** `e2e/` → `tests/e2e/`; `visual/` → `apps/web/visual/` · `DIRECTO` — 26/10/2026, rama `migracion/a0-4-mover-tests`. PR #117 (mergeado en `193575e`). Los dos `playwright*.config.ts` se quedan en la raíz con `testDir` actualizado (lo más simple: los scripts y las carpetas de reportes no cambian). La web excluye `visual/**` de Vitest, porque si no tomaba el spec de Playwright como propio.
- [x] **A0.5** Verificar `staging` en Render **[MANUAL]** · `MANUAL` — 26/10/2026, el dueño desplegó `staging` y confirmó que funciona.

### A1. Protocolo y contrato

- [~] **A1.1** `shared-types` → `protocol` · `DIRECTO` — 26/10/2026, rama `migracion/a1-1-protocol`. Listo, falta push y PR.
- [ ] **A1.2** Crear `packages/game-engine` · `DIRECTO`

### A2. Un paquete por juego **[PLAN]**

- [ ] **A2.0** Preparación (moduleResolution, `exports`, D-03, vitest) · `SDD-LITE`
- [ ] **A2.1** tateti · `SDD-LITE`
- [ ] **A2.2** limon-limon · `SDD-LITE`
- [ ] **A2.3** quien-soy · `SDD-LITE`
- [ ] **A2.4** torneo-futbol · `SDD-LITE`
- [ ] **A2.5** sintonia · `SDD-LITE`
- [ ] **A2.6** color-correcto · `SDD-LITE`
- [ ] **A2.7** tutifruti · `SDD-LITE`
- [ ] **A2.8** rayado-libre · `SDD-LITE`
- [ ] **A2.9** impostor · `SDD-LITE`
- [ ] **A2.10** recamara · `SDD-LITE`

### A3. Motores al paquete de cada juego **[PLAN]**

- [ ] **A3.0** Preparación (runner de tests, cobertura, `timers` de Tutifrutti, registro) · `SDD-LITE`
- [ ] **A3.1** tateti · `SDD-LITE`
- [ ] **A3.2** limon-limon · `SDD-LITE`
- [ ] **A3.3** quien-soy · `SDD-LITE`
- [ ] **A3.4** torneo-futbol · `SDD-LITE`
- [ ] **A3.5** sintonia · `SDD-LITE`
- [ ] **A3.6** color-correcto · `SDD-LITE`
- [ ] **A3.7** ruleta (crear el paquete) · `SDD-LITE`
- [ ] **A3.8** rayado-libre · `SDD-LITE`
- [ ] **A3.9** tutifruti (resolver el acople con `timers`) · `SDD-LITE`
- [ ] **A3.10** impostor · `SDD-LITE`
- [ ] **A3.11** recamara · `SDD-LITE`
- [ ] **A3.12** Cierre: borrar `apps/server/src/games/` y `engineTypes.ts` vacíos · `DIRECTO`
- [ ] **A3.13** Reescribir los skills `nuevo-juego-frontend` y `assets-imagenes-juego` (y la parte de juegos de `.claude/skills/CLAUDE.md`) **[PLAN]** · `DIRECTO`

### A3b. Turborepo y CI **[PLAN]**

- [ ] **A3b.1** `turbo.json`, scripts por paquete, `verify` con turbo · `SDD-LITE`
- [ ] **A3b.2** CI en paralelo y caché de `.turbo`. Anotar tiempos antes y después · `SDD-LITE`

### A4. Interior del servidor **[PLAN]**

- [ ] **A4.1** `infrastructure/` (env, logger, sentry, db, persistence) · `DIRECTO`
- [ ] **A4.2** `runtime/` (roomStore, gameRegistry) · `DIRECTO`
- [ ] **A4.3** `modules/auth/` · `DIRECTO`
- [ ] **A4.4** `modules/rooms/` y `modules/groups/` · `DIRECTO`
- [ ] **A4.5** `ws/` → `realtime/` · `DIRECTO`
- [ ] **A4.6** `server.ts` → `src/main.ts` · `DIRECTO`
- [ ] **A4.7** Reescribir el skill `backend-arquitectura` (y la parte de backend de `.claude/skills/CLAUDE.md`) **[PLAN]** · `DIRECTO`

### A5. Interior de la web

- [ ] **A5.1** `shared/` · `DIRECTO`
- [ ] **A5.2** `net/` · `DIRECTO`
- [ ] **A5.3** `app/` · `DIRECTO`
- [ ] **A5.4** Reescribir los skills `frontend-deuda-tecnica` y `frontend-seguridad-a11y` (y la parte de frontend de `.claude/skills/CLAUDE.md`) **[PLAN]** · `DIRECTO`

### A6. Reglas de dependencias

- [ ] **A6.1** `dependency-cruiser` y reglas (listar violaciones existentes) · `SDD-LITE`
- [ ] **A6.2** `deps:check` en el CI y en `verify` · `DIRECTO`

### A7. Cierre de la Fase A

- [ ] **A7.1** Documentación y READMEs actualizados; revisión final de los cinco skills y `CLAUDE.md` (ya reescritos en A3.13, A4.7 y A5.4; las reglas de commits y push siguen intactas) · `DIRECTO`
- [ ] **A7.2** Prueba manual completa en `staging` y E2E local **[MANUAL]** · `MANUAL`
- [ ] **A7.3** Decidir la promoción a `main` (después de B y C) **[MANUAL]** · `MANUAL`

---

## Fases siguientes (se detallan al llegar)

- [ ] **B** Entornos separados (base, Redis y claves JWT por ambiente) **[MANUAL]** · `SDD-COMPLETO`
- [ ] **C** Docker y Fly.io **[MANUAL]** · `SDD-COMPLETO`
- [ ] **D** Redis periódico (solo si hubo cambios) y versión del protocolo · `SDD-COMPLETO`
- [ ] **D2** Servidor a Fastify + Socket.IO · `SDD-COMPLETO`
- [ ] **E** Invitados (con Turnstile) · `SDD-COMPLETO`
- [ ] **F** Sitio `apps/site` con Next.js estático y `design-tokens` **[MANUAL]** · `SDD-COMPLETO`
- [ ] **H** Moderación · `SDD-COMPLETO`
- [ ] **G** Salas públicas, partida rápida y amigos (después de H) · `SDD-COMPLETO`
- [ ] **I** Contrato para juegos nuevos (eventos y modo de acción) · `SDD-COMPLETO`
- [ ] **J** Limpieza continua: `require` → `import`, Tailwind, archivos grandes · `SDD-COMPLETO`

---

## Decisiones abiertas

| Id   | Tema                                                                                   | Estado                     | Decisión |
| ---- | -------------------------------------------------------------------------------------- | -------------------------- | -------- |
| D-02 | Nombres de paquetes (`@juntada/server`, `web`, `protocol`, `game-engine`, `game-<id>`) | Pendiente                  |          |
| D-03 | `rayado-libre-scoring` usa `tutifruti-words`                                           | Pendiente                  |          |
| D-04 | `moduleResolution` y soporte de `exports`                                              | Pendiente (A2.0)           |          |
| D-05 | Separar el chat en `modules/chat`                                                      | Diferido a la Fase G       |          |
| D-06 | Alias de importación `@/` en la web                                                    | Diferido (evaluar tras A5) |          |
| D-07 | Forma de pasar `timers` al motor de Tutifrutti                                         | Pendiente (A3.9)           |          |

---

## Registro de sesiones

| #   | Fecha      | Ítems | Rama / PR                                      | Compuertas                                                                                                                                                                                                                   | Problemas o notas                                                                                                                                                                       | Próximo |
| --- | ---------- | ----- | ---------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- |
| 1   | 26/10/2026 | A0.1  | `migracion/a0-1-linea-base` (sin push)         | Obligatorias en verde; visuales rojos por entorno; E2E sin correr                                                                                                                                                            | Identidad de git del contenedor era de Claude: se frenó antes de commitear                                                                                                              | A0.2    |
| 2   | 26/10/2026 | A0.2  | `migracion/a0-2-mover-apps` (sin push)         | `pnpm verify` en verde, mismos totales (555 / 1321 / 148); `pnpm dev` levanta web (5173) y servidor (3001)                                                                                                                   | Rutas funcionales: workspace, ESLint, ignores, CODEOWNERS y `distDir` del servidor. El resto, rutas en docs, skills y comentarios. El lockfile sumó una línea `deprecated` de metadatos | A0.3    |
| 3   | 26/10/2026 | A0.3  | `migracion/a0-3-renombrar-paquetes` (sin push) | `pnpm verify` en verde, mismos totales (555 / 1321 / 148)                                                                                                                                                                    | 29 apariciones en 12 archivos; `ci.yml` (4 líneas) queda para el dueño por falta de permiso de workflows; el lockfile no cambia                                                         | A0.4    |
| 4   | 26/10/2026 | A0.4  | `migracion/a0-4-mover-tests` (sin push)        | `pnpm verify` en verde, mismos totales (555 / 1321 / 148); visuales: mismos 50 casos con las capturas en su nuevo lugar (siguen rojos solo por el Chromium del contenedor); E2E: mismos 21 tests en 13 archivos con `--list` | Se agregó `visual/**` al `exclude` de Vitest de la web. Desde esta sesión los commits van sin firmar (`commit.gpgsign false` en el repo)                                                | A0.5    |
| 5   | 26/10/2026 | A1.1  | `migracion/a1-1-protocol` (sin push)           | `pnpm verify` en verde, mismos totales (555 / 1321 / 148)                                                                                                                                                                    | 111 archivos: imports de `@juntada/shared-types`, `package.json` de las apps y menciones en docs y comentarios. El lockfile solo cambia nombre y ruta                                   | A1.2    |

---

## Problemas conocidos y cosas a retomar

_(anotar acá lo que aparezca y no sea parte del ítem actual)_

- `e2e/flujo-color-correcto-online.spec.ts` y `e2e/flujo-tutifruti-online.spec.ts` tienen un comentario que remite a `docs/color-correcto-plan.md` y `docs/tutifruti-plan.md`, borrados en `b17a5f4`. Son solo comentarios; no se tocan en la Fase A (mover no es cambiar). Limpiar en la Fase J.
- El commit `b17a5f4` ("documentacion de plan de migracion") incluyó además unos 40 archivos de la web (`ModePicker`, `DialogFrame`, `useModalDialog`, tests y capturas). Ya está en `staging`; no se rehace, solo se tiene en cuenta que la línea base de A0.1 parte de `146adcf`.
