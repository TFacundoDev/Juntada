# Progreso de la migración de Juntada

> **Regla permanente:** Claude Code no hace `push` ni abre PR sin que el dueño lo pida en esa sesión. Commits en español con el formato de `.claude/skills/CLAUDE.md`, autor el dueño, sin menciones a Claude. Un ítem en `[~]` con la anotación "listo, falta push y PR" espera tu autorización.
>
> **Cómo se usa:** al terminar una sesión, marcá el ítem como `[~]` (rama lista, o PR abierto si autorizaste el push); cuando el PR esté mergeado a `staging`, pasalo a `[x]`. Completá fecha, rama y PR en las notas y sumá una fila al registro de sesiones. Si un ítem queda a medias, dejalo sin tachar y anotá qué falta. El detalle de cada ítem está en `docs/PLAN_MIGRACION.md`.

**Leyenda:** `[ ]` pendiente · `[~]` en curso, rama lista sin push, o PR abierto sin mergear · `[x]` terminado y mergeado a `staging` · **[PLAN]** pide plan previo · **[MANUAL]** lo hace el dueño

**Modo de ejecución** (ver sección 6b del plan): `DIRECTO` = sin orquestador · `SDD-LITE` = Gentle AI con tasks, apply, verify y archive · `SDD-COMPLETO` = Gentle AI con las ocho fases (cambio en `openspec/changes/`)

**Próximo ítem:** A0.1

---

## Pendiente del dueño

> Lo que depende de vos para que la migración avance. Claude Code anota acá cada cosa nueva al terminar una sesión, y la tacha la sesión siguiente (o vos) cuando se resuelve. **Revisá esta lista antes de abrir una sesión nueva.**

- [x] Copiar `PLAN_MIGRACION.md` y `PROGRESO_MIGRACION.md` a `docs/` y subirlos a `staging` (hecho en `b17a5f4`).

---

## Línea base (completar en A0.1)

| Compuerta                                                    | Resultado | Duración |
| ------------------------------------------------------------ | --------- | -------- |
| `pnpm install --frozen-lockfile`                             |           |          |
| `pnpm lint`                                                  |           |          |
| `pnpm format:check`                                          |           |          |
| typecheck web                                                |           |          |
| typecheck paquetes (`pnpm typecheck:packages`)               |           |          |
| typecheck servidor                                           |           |          |
| `pnpm build:frontend`                                        |           |          |
| tests servidor                                               |           |          |
| tests web                                                    |           |          |
| **cantidad de tests** (servidor / web / paquetes / visuales) |           |          |
| tests paquetes                                               |           |          |
| `pnpm test:visual`                                           |           |          |
| `pnpm test:e2e` (local)                                      |           |          |
| **CI completo en GitHub**                                    |           |          |

Tests que ya fallaban o se saltaban antes de empezar: _(anotar)_

---

## FASE A. Estructura de carpetas

### A0. Preparación y mudanza de las apps

- [ ] **A0.1** Línea base y script `verify` · `DIRECTO`
- [ ] **A0.2** Mover `backend` → `apps/server` y `frontend` → `apps/web` **[PLAN]** · `SDD-LITE`
- [ ] **A0.3** Renombrar paquetes a `@juntada/server` y `@juntada/web` · `DIRECTO`
- [ ] **A0.4** `e2e/` → `tests/e2e/`; `visual/` → `apps/web/visual/` · `DIRECTO`
- [ ] **A0.5** Verificar `staging` en Render **[MANUAL]** · `MANUAL`

### A1. Protocolo y contrato

- [ ] **A1.1** `shared-types` → `protocol` · `DIRECTO`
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

| #   | Fecha | Ítems | Rama / PR | Compuertas | Problemas o notas | Próximo |
| --- | ----- | ----- | --------- | ---------- | ----------------- | ------- |
| 1   |       |       |           |            |                   |         |
| 2   |       |       |           |            |                   |         |
| 3   |       |       |           |            |                   |         |

---

## Problemas conocidos y cosas a retomar

_(anotar acá lo que aparezca y no sea parte del ítem actual)_

- `e2e/flujo-color-correcto-online.spec.ts` y `e2e/flujo-tutifruti-online.spec.ts` tienen un comentario que remite a `docs/color-correcto-plan.md` y `docs/tutifruti-plan.md`, borrados en `b17a5f4`. Son solo comentarios; no se tocan en la Fase A (mover no es cambiar). Limpiar en la Fase J.
- El commit `b17a5f4` ("documentacion de plan de migracion") incluyó además unos 40 archivos de la web (`ModePicker`, `DialogFrame`, `useModalDialog`, tests y capturas). Ya está en `staging`; no se rehace, solo se tiene en cuenta que la línea base de A0.1 parte de `146adcf`.
