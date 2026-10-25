# Plan de migración de Juntada

> **Para Claude Code:** este documento es tu guía. Leelo completo al empezar cada sesión, y leé también `docs/PROGRESO_MIGRACION.md` (la lista de pendientes). Trabajá **solo** en el ítem que corresponda según la sección 6. Si algo de este documento contradice lo que ves en el código, frená y avisá: no improvises.

---

## 1. Qué vamos a hacer y por qué

Juntada es una plataforma de juegos para jugar en grupo (hoy 11 juegos online y varios "próximamente"). Funciona y tiene usuarios reales. Está bien armada en lo esencial: monorepo con pnpm, TypeScript, mensajes validados con Zod, login propio, reconexión, Redis para recuperar salas, Sentry, Pino, CI y una suite grande de tests.

Lo que **no** está bien es la **organización de las carpetas**, que quedó como creció el proyecto (`backend/`, `frontend/` y 17 paquetes sueltos), y varias decisiones de infraestructura que el dueño quiere cambiar para poder escalar. El dueño decidió una **reingeniería gradual**: llevar el proyecto a una estructura nueva y a un conjunto de herramientas acordado, sin tirar lo que ya funciona.

La **prioridad número uno es la estructura de carpetas**. Todo lo que ya funciona se **mueve** a su lugar nuevo; no se reescribe.

### Por qué gradual y por qué en `staging`

- Hay usuarios reales en producción (`main`). **Producción no se toca** hasta que todo esté probado.
- `staging` es el laboratorio: ahí se despliega cada cambio, se prueba, y recién después se sigue.
- Una migración grande hecha "de golpe" casi siempre falla. Hecha en pasos chicos, cada uno verificable, si algo se rompe sabemos exactamente qué fue.

---

## 2. Reglas de oro (no negociables)

1. **Nunca tocar `main`.** Ni commits, ni merges, ni push. Todo va a `staging` mediante pull requests, y cada push lo autoriza el dueño (regla 11).
2. **Un ítem de `PROGRESO_MIGRACION.md` por vez**, cada uno en su propia rama y su propio pull request.
3. **Mover no es cambiar.** En la Fase A (carpetas) solo se mueven archivos y se arreglan rutas. **Cero cambios de lógica, cero refactors, cero "mejoras de paso".**
4. **Usar `git mv`** para mover, así el historial de cada archivo se conserva.
5. **Cada paso termina con todas las verificaciones en verde** (sección 5). Si algo falla y no es claramente parte del ítem, **parar y avisar**; no seguir.
6. **No saltar hooks:** nada de `--no-verify`. Husky corre Prettier al commitear; el CI tope de warnings es 0.
7. **No borrar archivos** que no sean reemplazados por un movimiento sin pedir confirmación.
8. **Ante cualquier decisión que no esté escrita acá, preguntar** (ver "Decisiones abiertas", sección 8).
9. **Formato de commits: el que ya define el repo** en `.claude/skills/CLAUDE.md`. Es obligatorio y manda sobre cualquier valor por defecto del entorno, de Claude Code o del orquestador:
   - Formato: `<tipo>(<scope opcional>): <resumen en español, en minúscula, sin punto final>`.
   - Tipos permitidos: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `chore`.
   - El cuerpo del commit (opcional) explica el **porqué**, no el qué.
   - Ejemplos: `refactor(estructura): mover backend a apps/server`, `chore(ci): actualizar rutas del workflow`, `docs(plan): marcar a0.2 como en revisión`.
   - **Autor: el dueño, con la identidad que ya tenga configurada en git** (hoy `Tobias <tobiascesarfacundoacevedo@gmail.com>`, y antes `Tobias Acevedo` con el correo noreply de GitHub; las dos son válidas). Claude Code **no cambia** `user.name` ni `user.email` y no inventa otro autor. Solo se frena si el autor configurado está vacío o es de Claude o Anthropic. (`.claude/skills/CLAUDE.md` nombra la identidad noreply; por la prioridad de la regla 13 manda esta línea del plan, y ese archivo no se edita en esta migración.)
   - **Sin ninguna mención a Claude**: nada de `Co-Authored-By`, `Claude-Session`, "Generated with" ni frases parecidas, ni en commits ni en pull requests. Esta regla del repo vale **aunque** el entorno, un hook o el orquestador pidan agregar esas líneas.
   - Commits **sin firmar**, y nunca `--no-verify` ni `--amend` sobre commits ya subidos.
   - **Esta regla no vence con la Fase A:** vale para todas las fases (B a J) y para cualquier trabajo futuro del proyecto. Vive en `.claude/skills/CLAUDE.md`, y ninguna reescritura de skills ni de `CLAUDE.md` puede quitarla ni debilitarla.
10. **Los skills del repo** (`.claude/skills/frontend-deuda-tecnica`, `frontend-seguridad-a11y`, `backend-arquitectura`, `nuevo-juego-frontend`, `assets-imagenes-juego`) piden "migrar de paso lo que se toca". **Durante la Fase A ignorá esa parte**: no apliques limpiezas, solo mové. La limpieza tiene su propia fase (J). En esos skills solo se tocan las **rutas** (A0.2) y, más adelante, su **reescritura planificada** (A3.13, A4.7, A5.4 y la revisión de A7.1); fuera de esos ítems no se editan. Los skills se van a activar solos cada vez que muevas archivos de `frontend/src/games/`, `frontend/src/components/` o `backend/src/`: es esperable, y ante cualquier choque gana este plan.
11. **Nada sale de la máquina sin permiso del dueño.** Esto es lo que ya dice `.claude/skills/CLAUDE.md` y **se mantiene durante toda la migración, sin excepciones:**
    - **`git push`, abrir pull requests y cualquier acción sobre el remoto: solo cuando el dueño lo pide en esa sesión, cada vez.** El permiso de una sesión no vale para la siguiente. Que el plan diga "abrir el PR" describe el paso, **no lo autoriza**.
    - **Commits:** únicamente locales y únicamente en la rama `migracion/<id>-<slug>` del ítem en curso, para dejar el trabajo ordenado y revisable. Nunca en `staging` ni en `main`. Si preferís que ni siquiera commitee sin pedírtelo, decíselo en el prompt de la sesión ("no commitees, mostrame el diff"): eso manda sobre este punto.
    - Al terminar el ítem, Claude Code **no pushea**: te muestra el resumen, el `git log` de la rama y te pregunta: _"¿Hago el push de `migracion/<rama>` y abro el PR contra `staging`?"_ Recién con tu "sí" lo hace.
    - Siempre prohibido, aunque el dueño lo pida de pasada, sin que lo repita con todas las letras: push a `main` o a `staging`, mergear pull requests, `--force` y borrar ramas.
12. **Formato del pull request:** título en el mismo estilo que los commits (`refactor(estructura): mover backend y frontend a apps/`) y cuerpo en español, **usando `.github/pull_request_template.md`** (Descripción / Tipo de cambio / Checklist). El checklist se marca **solo con lo que realmente se verificó**; lo que no se pudo correr (E2E, visuales) se deja sin marcar y se dice por qué. Agregar siempre el ítem del plan (por ejemplo `A0.2`) y el link a `docs/PROGRESO_MIGRACION.md`.
13. **Orden de prioridad si dos instrucciones chocan:** (1) lo que el dueño diga en la sesión, (2) las reglas de oro de este plan, (3) `.claude/skills/CLAUDE.md` y los skills del repo, (4) el orquestador (Gentle AI) y sus sub-agentes, (5) los valores por defecto de Claude Code o del entorno. Los sub-agentes de Gentle AI son globales del usuario y pueden traer sus propios hábitos (commitear solos, agregar firmas, abrir PR); **hay que recordárselo en cada prompt** (ver 6b) y revisar el primer commit de cada sesión.

---

## 3. Estado actual (auditado en `staging`; reauditado en el commit `146adcf`)

```
juntada/
├─ backend/                 Express 5 + ws, TypeScript, Drizzle, ioredis, pino
│  ├─ server.ts, src/app.ts
│  ├─ src/{auth, db, games, http, rooms, state, ws}/ + env.ts, logger.ts, sentry.ts
│  └─ test/                 tests con el runner de Node (tsx --test)
├─ frontend/                Vite 5 + React 18 + Tailwind 4 + React Router 7, PWA
│  └─ src/{components, features, games, hooks, pages, routing, theme, utils, ...}
├─ packages/                17 paquetes sueltos (@juntada/*-data, -scoring, -deck, ...)
├─ e2e/                     Playwright, flujos completos (no corren en el CI)
├─ visual/                  Playwright, capturas de componentes
├─ docs/, openspec/, .claude/skills/, .github/workflows/ci.yml, .husky/
├─ render.yaml              despliegue de producción en Render
└─ package.json, pnpm-workspace.yaml, eslint.config.js, vitest.config.ts, playwright*.config.ts
```

Hechos que importan para migrar:

- Nombres de paquetes actuales: `@juntada/backend`, `@juntada/frontend` y `@juntada/<nombre>` para cada paquete.
- **Los tests del backend usan el runner de Node** (`tsx --test`) con umbrales de cobertura (94% líneas / 79% ramas / 86% funciones sobre `src/**`). **Los paquetes y la web usan Vitest.** Son dos mundos distintos.
- El backend **sirve el frontend compilado** (`frontend/dist`) y inyecta etiquetas OpenGraph. Hay un test (`ogRoutes.test.ts`) que lee `frontend/dist/index.html`, por eso el CI compila la web antes de los tests del servidor. **Esa ruta se rompe al mover carpetas si no se corrige.**
- Muchos módulos del backend usan `require()` y `module.exports` mezclados con `import`, a menudo para evitar dependencias circulares. **No convertir en esta fase.**
- `staging` y `develop` apuntan al mismo commit; `main` no tiene nada que `staging` no tenga.
- **Typecheck y tests de `packages/` (agregado el 25/10, commit `e0d8524`):** hay un `tsconfig.packages.json` en la raíz con `include: ["packages/*/*.ts"]` y `types: []`, y el script `pnpm typecheck:packages`. El `vitest.config.ts` de la raíz descubre los tests con `include: ["packages/*/*.test.ts"]`. **Las dos rutas con comodín asumen que los archivos están directamente dentro de `packages/<paquete>/`.** Cuando A2 los mueva a `packages/games/<id>/src/`, esos comodines **dejan de encontrarlos y no falla nada: simplemente se deja de chequear**. Es el riesgo silencioso más importante de la Fase A (ver A2.0).
- El `package.json` de la raíz ahora declara `"type": "module"`. Afecta solo a los archivos de configuración de la raíz (`eslint.config.js`, `vitest.config.ts`, `playwright*.config.ts`); cada app y paquete tiene su propio `package.json`.
- `moduleResolution`: la web usa `bundler`, `tsconfig.packages.json` usa `bundler` y el servidor usa `nodenext`. Los tres soportan el campo `exports` de `package.json` (insumo para D-04).
- El CI ya corre `typecheck:packages` y `test:packages` (antes de los tests del servidor y de la web).
- Hay 11 juegos con motor en el backend: impostor, torneo-futbol, tateti, sintonia, limon-limon, tutifruti, ruleta, rayado-libre, color-correcto, quien-soy, recamara.
- `rayado-libre-scoring` depende de `tutifruti-words`: hay una **dependencia entre juegos** que hay que resolver (decisión D-03).

---

## 4. Decisiones tomadas

### Herramientas

| Tema                           | Decisión                                                                                                                                                     |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Lenguaje, gestor               | TypeScript, pnpm, monorepo                                                                                                                                   |
| App del juego                  | **Se queda en Vite + React** (`apps/web`). No se migra a Next                                                                                                |
| Landing / SEO                  | **Sitio aparte con Next.js estático** (`apps/site`), en `tudominio.com`; el juego en `app.tudominio.com`                                                     |
| Servidor                       | Hoy Express + `ws`. **Se migra a Fastify + Socket.IO** como fase propia (D2), después de las carpetas                                                        |
| Login                          | **Se mantiene el propio** (argon2, JWT, refresh con rotación). Better Auth queda para el futuro lejano                                                       |
| Base de datos                  | PostgreSQL con Drizzle (Supabase solo como base)                                                                                                             |
| Estado vivo                    | Memoria + **copia periódica a Redis** (no en cada acción, para cuidar el plan gratis). Guardar solo si hubo cambios, no guardar sin salas, guardar al apagar |
| 3D                             | React Three Fiber, para los juegos nuevos                                                                                                                    |
| Estado de pantalla / animación | Zustand y Framer Motion: se suman **solo cuando haga falta**, no por defecto                                                                                 |
| Monorepo tooling               | **Turborepo desde el paso A3b** (el CI hoy tarda)                                                                                                            |
| Hosting                        | Fly.io (São Paulo, pago) para el servidor; Cloudflare Pages para web y sitio; Redis en Upstash                                                               |

### Lo que se descarta

Convertir Redis en la fuente de verdad en vivo; guardar en Redis en cada acción; usar el auth de Supabase; migrar la app a Next.

---

## 5. Verificaciones obligatorias ("compuertas")

Antes de abrir cualquier pull request, todo esto tiene que pasar. En el ítem **A0.1** se crea un script `pnpm verify` que las encadena; desde ahí, usarlo y actualizarlo cuando cambien los nombres de paquetes.

```bash
pnpm install --frozen-lockfile
pnpm lint                                   # eslint, 0 warnings
pnpm format:check                           # prettier
pnpm --filter @juntada/frontend typecheck   # (luego @juntada/web)
pnpm --filter @juntada/backend typecheck    # (luego @juntada/server)
pnpm build:frontend
pnpm --filter @juntada/backend test         # runner de Node
pnpm --filter @juntada/frontend test        # vitest
pnpm typecheck:packages                     # tsc sobre packages/ (tsconfig.packages.json)
pnpm test:packages                          # vitest de la raíz
```

Extras, **en local, antes de mergear cambios que toquen rutas, servidor o conexión**:

```bash
pnpm test:visual     # capturas de componentes
pnpm test:e2e        # necesita Postgres local; flujos completos
```

Y **una prueba manual en `staging` ya desplegado** (la hace el dueño; ver ítem A0.5 y cada cierre de paso):
login → crear un grupo → abrir una sala → jugar una ronda de un juego → recargar la página en medio de la partida (reconexión).

### Si una compuerta falla

1. ¿Falla por algo que el ítem tocó (una ruta, un import, un path)? Corregirlo dentro del mismo ítem.
2. ¿Falla por algo que **ya fallaba antes**? Compará con la línea base de A0.1. Si ya fallaba, anotarlo en el progreso y seguir.
3. ¿No está claro? **Parar y avisar al dueño** con el mensaje de error completo.

---

## 6. Cómo se trabaja cada sesión

### Protocolo (para Claude Code)

El dueño puede iniciar cada sesión con una sola frase, por ejemplo: _"Leé docs/PLAN_MIGRACION.md y seguí con el trabajo."_ Este protocolo es lo que tenés que hacer en ese caso.

0. **Revisar el estado previo.** Leer `docs/PLAN_MIGRACION.md` y `docs/PROGRESO_MIGRACION.md`.
   - Si algún ítem está en `[~]` (rama local lista o PR abierto, sin mergear): verificar con `git fetch origin && git log origin/staging` si su rama ya se mergeó. Si sí, pasarlo a `[x]` y seguir. Si no, **no empezar otro ítem**: avisar al dueño qué falta (push y PR que él tiene que autorizar, o revisar y mergear el PR) y esperar.
1. **Elegir el ítem.** El primer ítem sin tachar (o el que indique el dueño). Decir en voz alta cuál es, su modo de ejecución y qué se va a hacer.
   - Si es **`[MANUAL]`**: **no lo hagas.** Explicale al dueño, paso a paso, qué le toca y qué necesitás que te confirme. Esperá su respuesta; no avances al siguiente ítem hasta que él lo tache o lo confirme.
2. **Actualizar la base:** `git fetch origin && git checkout staging && git pull`.
3. **Crear la rama:** `git checkout -b migracion/<id>-<slug>` (por ejemplo `migracion/a0-2-mover-apps`).
4. **Plan previo:** en los ítems marcados **[PLAN]**, escribir un plan breve y esperar aprobación antes de tocar archivos.
5. **Ejecutar según el modo** del ítem (sección 6b): `DIRECTO` sin orquestador; `SDD-LITE` con `tasks`, `apply`, `verify` y `archive`; `SDD-COMPLETO` con las ocho fases.
6. **Hacer solamente** lo que el ítem describe.
7. **Correr las compuertas** (sección 5).
8. **Actualizar `docs/PROGRESO_MIGRACION.md`:** marcar el ítem como `[~]` (rama lista o PR abierto), completar fecha, rama y notas, y sumar una fila al registro de sesiones. Si quedó algo pendiente o apareció un problema ajeno al ítem, anotarlo en "Problemas conocidos".
9. **Commits chicos y descriptivos, con el formato de la regla 9** (español, `tipo(scope): resumen`, autor el dueño, sin firmas de Claude). Antes de pedir permiso para el push, correr `git log -5 --format='%an <%ae>%n%B---'` y confirmar que el autor y el mensaje cumplen; si no, corregirlo (solo commits locales, aún sin subir). **Después preguntar al dueño** si hace el push y abre el PR (regla 11). Con su "sí": push de la rama, pull request **contra `staging`** con el formato de la regla 12, y **no mergear**: lo revisa y mergea el dueño. Sin su "sí", dejar la rama local y el ítem en `[~]` anotando "listo, falta push y PR".
10. **Terminar con un resumen corto** que siempre incluya estas partes, en este orden:
    - **Qué se hizo y qué se verificó** (compuertas en verde o en rojo).
    - **Te toca a vos** (obligatorio, aunque sea una sola línea). Listar de forma concreta **todo lo que depende del dueño**:
      1. **autorizar o no el push y el PR** (la pregunta de la regla 11) y, ya abierto, revisarlo y mergearlo (con el link),
      2. la **prueba manual en `staging`** una vez desplegado el merge (login, crear un grupo, jugar una ronda, recargar en medio de la partida),
      3. los **E2E o pruebas visuales en local** que Claude Code no pudo correr,
      4. las **tareas `[MANUAL]`** que se acercan (cuentas, DNS, secretos, paneles),
      5. las **decisiones abiertas** que hay que tomar antes del próximo ítem.
         Si no hay nada, decir _"Nada pendiente de tu lado"_.
    - **Cuál es el próximo ítem.**
11. **Dejar lo pendiente del dueño anotado** en la sección "Pendiente del dueño" de `docs/PROGRESO_MIGRACION.md`, para que no dependa de que alguien lea el resumen de la sesión. El dueño o la sesión siguiente lo tachan cuando se resuelve.

**El tilde `[x]`** significa "terminado **y mergeado a `staging`**". Lo pone la sesión siguiente (paso 0) o el propio dueño.

### Prompt para pegar al empezar cada sesión

**El corto (alcanza en la mayoría de los casos):**

```
Leé docs/PLAN_MIGRACION.md y seguí con el trabajo.
```

Con eso, Claude Code lee el plan y el progreso, aplica el protocolo de arriba y respeta el modo de cada ítem (6b). Las versiones más largas de la sección 6b sirven si querés **forzar** un ítem puntual o reforzar alguna regla.

### Recomendado: que cada sesión sepa del plan sin que lo digas

Agregar al `CLAUDE.md` de la raíz del repo (crearlo si no existe), así Claude Code lo ve siempre al abrir el proyecto:

```
## Migración en curso
Este repo está en una reingeniería gradual. Antes de hacer cualquier cambio estructural,
leé docs/PLAN_MIGRACION.md (reglas, estructura objetivo y protocolo) y
docs/PROGRESO_MIGRACION.md (qué está hecho y qué sigue). No toques main.
No hagas limpiezas de paso durante la Fase A. Si algo no está claro, preguntá.
Push y PR: solo cuando yo lo pido en la sesión, cada vez (regla 11 del plan).
Commits locales solo en ramas migracion/*. Formato de commits y PR: el de
.claude/skills/CLAUDE.md, autor yo, sin menciones a Claude.
```

### Cómo conviene organizar el trabajo (recomendación)

- **Una sesión = un ítem** (o un par de ítems muy chicos). Sesiones cortas con contexto limpio rinden mejor que una sesión larguísima. Cada ítem está pensado para entrar en una sesión.
- **Orden estricto dentro de la Fase A.** Los pasos se pisan entre sí (tocan el mismo lockfile y los mismos archivos de configuración). **No trabajar dos ítems de la Fase A en paralelo.**
- **Mergear de a uno.** Cada pull request se revisa, se prueba en `staging` y se mergea antes de empezar el siguiente. No acumular ramas.
- **Los ítems [PLAN]** (A0.2, A2, A3, A3.13, A3b, A4, A4.7, A5.4) piden plan previo porque tienen más riesgo o porque cambian contenido (los skills).
- **Para aprender el código:** el dueño quiere dominar lo que se hace. Recomendación: que él mismo haga a mano el primer movimiento de cada tipo (por ejemplo `A0.2` y el primer juego en `A2` y `A3`), y que Claude Code haga el resto siguiendo ese ejemplo. Revisar cada diff antes de mergear.
- **Los ítems manuales** (cuentas, DNS, secretos, paneles) los hace el dueño; están marcados como **[MANUAL]**.

---

## 6b. Cuándo usar el orquestador (Gentle AI)

El dueño tiene instalado **Gentle AI**, que convierte a Claude Code en un entorno de desarrollo guiado por especificaciones (SDD). Instala ocho fases como sub-agentes: `explore`, `propose`, `spec`, `design`, `tasks`, `apply`, `verify` y `archive`. Los cambios se documentan en `openspec/changes/`.

**Idea central:** este plan y `PROGRESO_MIGRACION.md` **ya hacen el trabajo de las fases de pensar** (proponer, especificar, diseñar y listar tareas) para la Fase A. Por eso no se corre el ciclo completo en cada ítem. Cada ítem de este plan lleva una etiqueta de **modo de ejecución**:

| Modo                 | Qué significa                                                                                                                                                                                | Cuándo                                                                                                                                                    |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **`[DIRECTO]`**      | Sin orquestador. Claude Code sigue el protocolo de la sección 6 tal cual                                                                                                                     | Movimientos mecánicos y simples (A0.1, A0.3, A0.4, A1.x, A3.12, A3.13, A4.x, A5.x, A6.2, A7.1). Correr ocho fases por un `git mv` es trámite sin valor    |
| **`[SDD-LITE]`**     | El orquestador corre solo `tasks` (divide el ítem en subtareas), `apply`, `verify` y `archive`. **Se saltan** `explore`, `propose`, `spec` y `design`, porque ya están escritas en este plan | Ítems con más riesgo o más piezas (A0.2, A2.x, A3.x, A3b.x, A6.1). Los ítems **[PLAN]** entran acá                                                        |
| **`[SDD-COMPLETO]`** | Las ocho fases, generando un cambio en `openspec/changes/<nombre>`                                                                                                                           | Fases B a J: tienen decisiones de diseño reales (Fastify + Socket.IO, invitados, sitio, contrato de eventos). Acá `explore`, `spec` y `design` sí aportan |
| **`[MANUAL]`**       | Lo hace el dueño                                                                                                                                                                             | Cuentas, DNS, secretos, paneles, pruebas manuales                                                                                                         |

### Cómo se mapean las fases de Gentle AI a este plan (en `[SDD-LITE]`)

| Fase de Gentle AI | En esta migración                                                                                                                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `tasks`           | Dividir el ítem en pasos chicos, siguiendo la receta del propio ítem (no inventar otra)                                                                                                                                |
| `apply`           | Hacer el movimiento o cambio descripto. **Sin limpiezas de paso**                                                                                                                                                      |
| `verify`          | Correr **las compuertas de la sección 5** (`pnpm verify`). Esa es la verificación; no definir otra                                                                                                                     |
| `archive`         | Marcar el ítem como `[~]` en `PROGRESO_MIGRACION.md` (el `[x]` llega recién con el merge), completar fecha, rama, PR y notas, y sumar la fila al registro de sesiones. Sin push: la pregunta de la regla 11 va después |

### Reglas para el orquestador (innegociables)

1. **Un ítem a la vez, en orden.** En la Fase A **no repartir ítems entre sub-agentes en paralelo**: se pisan en el lockfile y en la configuración. Dentro de un mismo ítem tampoco ejecutar sub-agentes `apply` en paralelo.
2. **Las reglas de oro (sección 2) mandan** sobre cualquier comportamiento por defecto del orquestador: no tocar `main`, no mergear, usar `git mv`, no saltar hooks, no limpiar de paso, **formato de commits y de PR del repo, autor el dueño y cero menciones a Claude** (reglas 9, 11, 12 y 13). El sub-agente `apply` es el que más commitea: pedile explícitamente que respete esto.
3. **Una sola fuente de verdad del avance: `PROGRESO_MIGRACION.md`.** En `[SDD-COMPLETO]`, el cambio de OpenSpec se **enlaza** desde el ítem de la fase (por ejemplo, `ver openspec/changes/d2-fastify-socketio`), pero el estado (hecho o pendiente) se lleva acá, no en dos lugares.
4. **No generar cambios de OpenSpec para la Fase A.** No hay `openspec/changes/` por cada `git mv`. El historial de la Fase A es este plan, el registro de sesiones y los pull requests.
5. **Al terminar un `[SDD-COMPLETO]`:** archivar el cambio en `openspec/changes/archive/` y después tachar la fase en el progreso.
6. **Si el orquestador propone algo que contradice este plan, gana el plan.** Parar y avisar.

### Prompts para pegar al empezar la sesión

**`[DIRECTO]`**

```
Leé docs/PLAN_MIGRACION.md y docs/PROGRESO_MIGRACION.md.
Sin orquestador: seguí el protocolo de la sección 6 en el primer ítem sin tachar
(o en este, si lo indico: ____). Un solo ítem. No toques main.
```

(Los prompts no repiten las reglas de commits porque ya están en el plan y en el `CLAUDE.md` de la raíz; en `[SDD-LITE]` y `[SDD-COMPLETO]` se repiten a propósito, porque los sub-agentes del orquestador no siempre leen el plan completo.)

**`[SDD-LITE]`**

```
Leé docs/PLAN_MIGRACION.md (sección 6b incluida) y docs/PROGRESO_MIGRACION.md.
Usá el orquestador en modo SDD-LITE para el primer ítem sin tachar
(o este: ____): solo tasks, apply, verify y archive. Saltá explore, propose,
spec y design: ya están en el plan. verify = las compuertas de la sección 5.
Un ítem, sin sub-agentes en paralelo, sin limpiezas de paso, sin tocar main.
Commits y PR según las reglas 9, 11 y 12 (español, tipo(scope): resumen, autor yo,
sin Co-Authored-By ni menciones a Claude), también los que haga el sub-agente apply.
Al terminar NO pushees: mostrame el resumen y preguntame si hacés el push y abrís el PR
contra staging (regla 11). Nunca mergees.
```

**`[SDD-COMPLETO]`** (Fases B a J)

```
Leé docs/PLAN_MIGRACION.md y docs/PROGRESO_MIGRACION.md.
Usá el orquestador con las ocho fases para la fase: ____.
El cambio de OpenSpec va en openspec/changes/<nombre>. Antes de aplicar,
mostrame la propuesta, el diseño y las tareas, y esperá mi aprobación.
Enlazá el cambio desde PROGRESO_MIGRACION.md y llevá el estado ahí.
Respetá las reglas de oro de la sección 2 (incluido el formato de commits y PR,
autor yo, sin menciones a Claude). No toques main.
```

---

## 7. Estructura objetivo

```
juntada/
├─ apps/
│  ├─ web/                    ← antes frontend/ (Vite + React, el juego)
│  │  ├─ src/
│  │  │  ├─ app/              ← App, RootLayout, routes, routing, main
│  │  │  ├─ features/         ← auth, multiplayer (lobby, grupos, chat, perfil)
│  │  │  ├─ games/            ← pantalla de cada juego (igual que hoy)
│  │  │  ├─ net/              ← conexión con el servidor, sesión local/remota
│  │  │  └─ shared/           ← components, hooks, theme, utils, types
│  │  └─ visual/              ← tests de capturas de componentes
│  │
│  ├─ server/                 ← antes backend/
│  │  ├─ src/
│  │  │  ├─ main.ts           ← arranque (antes server.ts)
│  │  │  ├─ app.ts
│  │  │  ├─ http/
│  │  │  ├─ realtime/         ← antes ws/
│  │  │  ├─ modules/          ← auth/, rooms/, groups/  (chat/, friends/, ... después)
│  │  │  ├─ runtime/          ← roomStore, gameRegistry, timers
│  │  │  └─ infrastructure/   ← db/, persistence (Redis), env, logger, sentry
│  │  └─ test/
│  │
│  └─ site/                   ← NUEVO (Fase F): landing con Next.js estático
│
├─ packages/
│  ├─ game-engine/            ← el contrato GameEngine (+ ENGINE_ERRORS)
│  ├─ protocol/               ← antes shared-types
│  ├─ core-utils/
│  ├─ games/
│  │  ├─ tateti/ limon-limon/ quien-soy/ torneo-futbol/ sintonia/
│  │  ├─ color-correcto/ rayado-libre/ tutifruti/ impostor/ recamara/ ruleta/
│  │  └─ (cada una ver abajo)
│  └─ tooling/                ← (opcional) configuraciones compartidas
│
├─ tests/
│  └─ e2e/                    ← flujos completos con varios jugadores
├─ docs/  .github/  .husky/  .claude/skills/  openspec/
└─ pnpm-workspace.yaml  turbo.json (desde A3b)
```

### Forma de un paquete de juego

```
packages/games/tutifruti/
├─ package.json            ← "name": "@juntada/game-tutifruti"
│                             exports: "." (reglas, seguro para el navegador)
│                                      "./engine" (motor del servidor)
├─ src/
│  ├─ index.ts             ← reglas puras: datos, puntaje, palabras (lo usan web y servidor)
│  ├─ data.ts, scoring.ts, words.ts   ← lo que antes eran paquetes sueltos
│  └─ engine.ts            ← el motor del servidor (antes backend/src/games/tutifruti/engine.ts)
└─ test/                   ← tests (con el runner que ya usaban)
```

**Por qué dos puntos de entrada (`.` y `./engine`):** la web importa las reglas para el modo local. Si importara el motor del servidor por error, podría meter código de servidor en el navegador. Con dos entradas, la web solo usa la `.` y una regla automática (paso A6) lo verifica.

### Tabla de movimientos

| Hoy                                                                  | Después                                         |
| -------------------------------------------------------------------- | ----------------------------------------------- |
| `backend/`                                                           | `apps/server/`                                  |
| `backend/server.ts`                                                  | `apps/server/src/main.ts` (A4.6)                |
| `backend/src/ws/*`                                                   | `apps/server/src/realtime/*`                    |
| `backend/src/rooms/{roomService,roomCode,rosterUtils,constants}.ts`  | `apps/server/src/modules/rooms/`                |
| `backend/src/rooms/groupService.ts`                                  | `apps/server/src/modules/groups/`               |
| `backend/src/auth/*`                                                 | `apps/server/src/modules/auth/*`                |
| `backend/src/state/roomStore.ts`                                     | `apps/server/src/runtime/roomStore.ts`          |
| `backend/src/state/persistence.ts`                                   | `apps/server/src/infrastructure/persistence.ts` |
| `backend/src/db/*`                                                   | `apps/server/src/infrastructure/db/*`           |
| `backend/src/{env,logger,sentry}.ts`                                 | `apps/server/src/infrastructure/`               |
| `backend/src/games/engineTypes.ts`                                   | `packages/game-engine/src/index.ts`             |
| `backend/src/games/registry.ts`                                      | `apps/server/src/runtime/gameRegistry.ts`       |
| `backend/src/games/<juego>/engine.ts`                                | `packages/games/<juego>/src/engine.ts`          |
| `backend/test/<juego>/*`                                             | `packages/games/<juego>/test/`                  |
| `frontend/`                                                          | `apps/web/`                                     |
| `frontend/src/{App,RootLayout,routes,routing,main}`                  | `apps/web/src/app/`                             |
| `frontend/src/{components,hooks,theme,utils,types,test}`             | `apps/web/src/shared/`                          |
| `frontend/src/features/multiplayer/services/*`                       | `apps/web/src/net/`                             |
| `packages/shared-types`                                              | `packages/protocol`                             |
| `packages/<juego>-data/-scoring/-deck/-board/-bracket/-words/-rules` | dentro de `packages/games/<juego>/src/`         |
| `packages/recamara-engine`                                           | `packages/games/recamara/src/`                  |
| `e2e/` + `playwright.config.ts`                                      | `tests/e2e/`                                    |
| `visual/` + `frontend/visual/` + `playwright.visual.config.ts`       | `apps/web/visual/`                              |

**Ajuste respecto de versiones anteriores:** los handlers de grupos (`ws/groupHandlers.ts`) **se quedan en `realtime/`** durante la Fase A. Se van a reescribir en la fase D2 (Socket.IO) y moverlos antes obligaría a hacer el trabajo dos veces.

### Reglas de dependencias (se verifican en A6)

```
packages/protocol      → solo zod
packages/core-utils    → nada
packages/game-engine   → protocol (solo tipos)
packages/games/*       → game-engine, protocol, core-utils   (NUNCA apps/*)
apps/server            → game-engine, protocol, games/*  (incluye ./engine)
apps/web               → protocol, game-engine, games/*  (SOLO la entrada ".", nunca "./engine")
apps/site              → (nada del servidor ni de la web)
apps/web ⟷ apps/server → no se importan entre sí
```

---

## 8. Decisiones abiertas

Preguntar al dueño antes de resolverlas por tu cuenta.

| Id   | Tema                                                                    | Recomendación                                                                                                                                                                                                             |
| ---- | ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| D-02 | Nombres finales de paquetes                                             | `@juntada/server`, `@juntada/web`, `@juntada/protocol`, `@juntada/game-engine`, `@juntada/game-<id>`                                                                                                                      |
| D-03 | `rayado-libre-scoring` usa `tutifruti-words` (dependencia entre juegos) | Si el contenido es genérico (normalizar y comparar palabras), moverlo a `core-utils`. Si es específico de Tutifrutti, dejar la excepción documentada en la regla de A6                                                    |
| D-04 | `moduleResolution` del TypeScript del repo y soporte de `exports`       | Web y paquetes usan `bundler` y el servidor `nodenext`: los tres soportan `exports`. Confirmarlo con una prueba real en A2.0 (importar una subruta desde el servidor y desde la web) antes de dar la decisión por cerrada |
| D-05 | Mover `messaging.ts` y separar el chat en `modules/chat`                | **No ahora.** Es un cambio de código. Se hace en la Fase G                                                                                                                                                                |
| D-06 | Alias de importación (`@/...`) en la web                                | **No ahora.** Se evalúa después de A5                                                                                                                                                                                     |
| D-07 | Forma de pasar `timers` al motor de Tutifrutti                          | Decidir en A3.9, preguntando al dueño antes de implementar                                                                                                                                                                |

---

# FASE A. Estructura de carpetas (la principal)

## A0. Preparación y mudanza de las apps

### A0.1 Línea base y script `verify` `[DIRECTO]`

- **Objetivo:** saber con certeza cómo está todo **antes** de mover nada.
- **Por qué:** si más adelante algo falla, necesitamos poder distinguir "lo rompí yo" de "ya estaba así". También sirve para medir cuánto tarda el CI.
- **Hacer:**
  - Correr todas las compuertas sobre `staging` sin cambios y anotar el resultado y la duración de cada una en `PROGRESO_MIGRACION.md`.
  - Crear el script raíz `verify` en `package.json` que encadene las compuertas de la sección 5.
  - Anotar qué tests ya fallaban o se saltaban, si los hay.
  - **Anotar también la cantidad de tests y archivos de test de cada suite** (servidor, web, `packages/` y visuales). Es el número que hay que reproducir exacto después de cada movimiento: si baja, algo dejó de descubrirse.
  - Partir de `staging` en el commit `146adcf` o posterior; la línea base se mide ahí, no en `0ceca08`.
- **Verificar:** `pnpm verify` corre completo y reproduce la línea base.
- **Cuidado:** no arreglar nada que falle; solo anotar.

### A0.2 Mover `backend` y `frontend` a `apps/` **[PLAN]** `[SDD-LITE]`

- **Objetivo:** `backend/` → `apps/server/`, `frontend/` → `apps/web/`. Los **nombres de paquete no cambian todavía**.
- **Por qué:** es el cambio más visible y el que más rutas rompe. Hacerlo solo, sin renombrar nada más, deja un único tipo de error posible: rutas.
- **Hacer:**
  1. `mkdir apps` y `git mv backend apps/server`, `git mv frontend apps/web`.
  2. `pnpm-workspace.yaml`: reemplazar `"backend"` y `"frontend"` por `"apps/*"`, mantener `"packages/*"`.
  3. Buscar y corregir **toda** referencia a las rutas viejas. Usar `grep -rn "backend/\|frontend/\|\.\./packages\|\.\./\.\./packages"` y revisar:
     - `tsconfig*.json` de ambas apps (`extends`, `paths`, `references`, `include`; los `../packages/...` pasan a `../../packages/...`).
     - `vite.config.ts`, `vitest.config.ts` (raíz y web), `eslint.config.js`, `playwright*.config.ts`, `.prettierignore`, `.gitignore`.
     - `apps/server`: **la ruta con la que el servidor sirve `frontend/dist`** (buscar `dist` en `src/http/routes.ts` y similares) y el test `ogRoutes.test.ts`. Pasa a `apps/web/dist`.
     - `drizzle.config.ts`, `.env.example` (rutas relativas).
     - `.github/workflows/ci.yml`, `.github/CODEOWNERS`, `.husky/pre-commit`, `lint-staged` en el `package.json` raíz.
     - `render.yaml` y los scripts raíz de `package.json` (`dev:backend`, `start`, etc.).
     - `README.md`, `packages/README.md`, `apps/server/src/README.md` y los demás READMEs: actualizar las rutas mencionadas.
     - `.claude/skills/*/SKILL.md` y cualquier `CLAUDE.md`: **actualizar las rutas** (`backend/src` → `apps/server/src`, `frontend/src` → `apps/web/src`, `backend/test` → `apps/server/test`). Los skills usan esas rutas **en el campo `description`** para activarse, así que hay que corregir también esa línea del encabezado de cada `SKILL.md` (si no, dejan de activarse). Archivos concretos: `.claude/skills/CLAUDE.md`, los cinco `SKILL.md`, y `.github/CODEOWNERS` (que hoy menciona `/backend/src/auth/` y `/backend/src/ws/`).
     - `.github/pull_request_template.md`: revisar que no mencione rutas viejas.
  4. `pnpm install` para regenerar los enlaces del workspace.
- **Verificar:** todas las compuertas en verde, y `pnpm dev` levanta servidor y web.
- **Cuidado:** no tocar código de lógica. Si un test falla por una ruta, corregir la ruta, no el test. **Los nombres `@juntada/backend` y `@juntada/frontend` se mantienen** hasta A0.3.

### A0.3 Renombrar paquetes de las apps `[DIRECTO]`

- **Objetivo:** `@juntada/backend` → `@juntada/server`, `@juntada/frontend` → `@juntada/web`.
- **Por qué:** que los nombres coincidan con las carpetas. Se hace en un paso separado para que un error de nombre no se confunda con uno de ruta.
- **Hacer:** cambiar el `name` de cada `package.json`, y buscar/reemplazar `@juntada/backend` y `@juntada/frontend` en scripts raíz, `.github/workflows/ci.yml`, `playwright*.config.ts`, `render.yaml`, READMEs y skills. Actualizar el script `verify`. `pnpm install`.
- **Verificar:** compuertas en verde.

### A0.4 Mover los tests de punta a punta y los visuales `[DIRECTO]`

- **Objetivo:** `e2e/` → `tests/e2e/`; `visual/` y `frontend/visual/` → `apps/web/visual/`.
- **Por qué:** los E2E prueban la app completa (web y servidor juntos) y no pertenecen a ninguna app; los visuales prueban componentes de la web y sí.
- **Hacer:**
  - `git mv e2e tests/e2e`; ajustar `testDir`, `webServer`, imports de `fixtures.ts` y rutas en `playwright.config.ts`.
  - `git mv visual apps/web/visual/` (el `ui-avisos.spec.ts` y su carpeta de capturas `ui-avisos.spec.ts-snapshots`) y unir con `apps/web/visual/harness.tsx` (ya ahí tras A0.2). Mover `playwright.visual.config.ts` junto a esos archivos o dejarlo en la raíz con `testDir` actualizado, lo que resulte más simple.
  - Actualizar scripts raíz `test:e2e` y `test:visual`.
- **Verificar:** `pnpm test:visual` **sin regenerar capturas**: tienen que coincidir con las existentes. Si no coinciden, hay un error de ruta o de configuración, no hay que actualizar las capturas.
- **Cuidado:** los E2E necesitan Postgres local; si no se pueden correr, anotarlo y pedirle al dueño que los corra.

### A0.5 Verificar `staging` en Render **[MANUAL]**

- **Objetivo:** confirmar que el servicio de staging sigue construyendo y arrancando con la nueva estructura.
- **Por qué:** el panel de Render tiene su propia configuración (comando de build, de inicio, directorio raíz) que no está en el repo y puede apuntar a rutas viejas.
- **Hacer (el dueño):** con A0.1 a A0.4 ya mergeados a `staging` (de a uno, como pide el protocolo), revisar en el panel de Render los comandos de build y de inicio, hacer el deploy y correr la prueba manual de la sección 5.
- **Verificar:** staging funciona igual que antes.

## A1. Protocolo y contrato

### A1.1 `shared-types` → `protocol` `[DIRECTO]`

- **Hacer:** `git mv packages/shared-types packages/protocol`; `name` pasa a `@juntada/protocol`; reemplazar el nombre en **todos** los imports, `package.json` y documentación. `pnpm install`.
- **Verificar:** compuertas en verde.
- **Por qué:** el nombre describe lo que realmente es: el contrato de mensajes entre cliente y servidor.

### A1.2 Crear `packages/game-engine` `[DIRECTO]`

- **Hacer:** crear el paquete `@juntada/game-engine` con la interfaz `GameEngine` y `ENGINE_ERRORS` movidas desde `apps/server/src/games/engineTypes.ts`. En ese archivo viejo dejar solo un `export` que reexporte desde el paquete nuevo (para no tener que tocar los imports de los 11 motores todavía). `game-engine` depende de `protocol` solo por tipos (`Room`).
- **Verificar:** typecheck del servidor y tests en verde.
- **Por qué:** los motores de juego van a vivir en paquetes. El contrato que implementan tiene que vivir en un lugar al que esos paquetes puedan llegar sin depender del servidor.

## A2. Un paquete por juego **[PLAN]** (modo `[SDD-LITE]`, ver 6b)

**Qué pasa en este paso:** hoy cada juego tiene sus reglas repartidas en varios paquetes chicos (`tutifruti-data`, `tutifruti-scoring`, `tutifruti-words`). Se juntan en **un solo paquete por juego** dentro de `packages/games/`. Los **motores del servidor todavía no se mueven** (eso es A3).

**Una sesión por juego**, en este orden (de menos a más riesgo):

| Ítem  | Juego          | Paquetes que se juntan                                                             |
| ----- | -------------- | ---------------------------------------------------------------------------------- |
| A2.0  | Preparación    | ver abajo                                                                          |
| A2.1  | tateti         | `tateti-board`                                                                     |
| A2.2  | limon-limon    | `limon-limon-deck`                                                                 |
| A2.3  | quien-soy      | `quien-soy-data`                                                                   |
| A2.4  | torneo-futbol  | `torneo-futbol-bracket`                                                            |
| A2.5  | sintonia       | `sintonia-data`, `sintonia-scoring`                                                |
| A2.6  | color-correcto | `color-correcto-scoring`                                                           |
| A2.7  | tutifruti      | `tutifruti-data`, `tutifruti-scoring`, `tutifruti-words`                           |
| A2.8  | rayado-libre   | `rayado-libre-data`, `rayado-libre-scoring` (depende de tutifruti-words; ver D-03) |
| A2.9  | impostor       | `impostor-data`, `impostor-match-rules`                                            |
| A2.10 | recamara       | `recamara-engine`                                                                  |

### A2.0 Preparación `[SDD-LITE]`

- Verificar el `moduleResolution` de los `tsconfig` y si el repo soporta el campo `exports` de `package.json` con subrutas (decisión D-04).
- Resolver D-03 (preguntarle al dueño si hace falta).
- Leer el `vitest.config.ts` de la raíz (`include: ["packages/*/*.test.ts"]`) y el `tsconfig.packages.json` (`include: ["packages/*/*.ts"]`). Ambos comodines **no alcanzan** `packages/games/<id>/src/`. Dejar los dos configurados para que cubran _a la vez_ los paquetes viejos que todavía existen y los nuevos de `packages/games/*` (por ejemplo, sumar `packages/games/*/src/**/*.ts` y `packages/games/*/src/**/*.test.ts`), **antes de mover el primer juego**.
- Dejar escrito en el progreso cómo contar los tests (`pnpm test:packages` reporta el total) y la cantidad de la línea base de A0.1.
- **No mover nada todavía.**

### Receta para cada juego (A2.1 a A2.10) `[SDD-LITE]`

1. `mkdir -p packages/games/<id>/src`.
2. `git mv` el contenido de cada paquete viejo a un archivo propio dentro de `src/` (por ejemplo `data.ts`, `scoring.ts`, `words.ts`), junto con sus tests.
3. Crear `package.json` con `"name": "@juntada/game-<id>"` y el campo `exports`: `"."` apunta a `src/index.ts`.
4. `src/index.ts` **reexporta** lo que antes exportaban los paquetes viejos. **Si dos paquetes viejos exportaban el mismo nombre, hay un conflicto**: resolverlo con subrutas (`"./scoring"`, `"./data"`) y pedir confirmación.
5. En `apps/web` y `apps/server`, reemplazar los imports de los paquetes viejos por el nuevo y actualizar sus `dependencies`.
6. Borrar los paquetes viejos (vacíos) y `pnpm install`.
7. Compuertas en verde, **incluida `pnpm typecheck:packages`**, y **la cantidad de tests de `packages/` igual a la de antes del movimiento** (los tests se movieron, no se perdieron ni se duplicaron). Si el total baja, los comodines de A2.0 no están encontrando los archivos nuevos. Pull request. Mergear. Siguiente juego.

- **Por qué de a uno:** cada juego es independiente; si uno falla, los demás ya mergeados siguen bien.
- **Cuidado:** el motor del servidor sigue en `apps/server/src/games/<id>/engine.ts` y ahora importa del paquete nuevo; **no lo muevas todavía**.

## A3. Motores de juego al paquete de cada juego **[PLAN]**

**Qué pasa en este paso:** el archivo `engine.ts` de cada juego (la lógica que corre en el servidor) se mueve a su paquete. A partir de acá, **todo lo de un juego en reglas vive en una sola carpeta**.

### A3.0 Preparación (leer, no mover) `[SDD-LITE]`

Anotar en el progreso la respuesta a cada una:

- **`tsconfig.packages.json` tiene `types: []`:** los motores y sus tests usan `node:test` y globales de Node, que ese tsconfig no ve. Los archivos `src/engine.ts` y `test/` de cada juego **no** deben entrar en ese chequeo tal cual: darles un tsconfig propio con `types: ["node"]` (o excluirlos de `tsconfig.packages.json` y chequearlos con un script del paquete). Resolverlo en A3.0 y anotar la decisión.
- **Tests:** los del backend usan el **runner de Node** (`tsx --test`). Al mover `apps/server/test/<juego>/` a `packages/games/<id>/test/`, **mantener ese runner**: cada paquete tiene su propio script `"test": "tsx --test"`. **No convertir a Vitest** y **evitar que el Vitest de la raíz los recoja** (excluirlos del `include`).
- **Cobertura:** `test:coverage` del servidor mide solo `src/**` con umbrales 94/79/86. Al sacar los motores de `apps/server/src`, la cobertura **cambia**. Definir cómo medir los motores en su nueva ubicación y qué umbrales usar, sin bajar la vara.
- **Acople conocido:** el motor de Tutifrutti usa `timers` de `roomStore` (`require("../../state/roomStore")`). Es el **único** motor con una dependencia del servidor. Pasarla como dependencia inyectada (por ejemplo, recibir `timers` o un objeto equivalente en una función de inicialización) y **preguntar al dueño cuál es la forma preferida antes de implementarlo**.
- **Registro:** `registry.ts` usa `require("./<juego>/engine")`. Pasará a importar de `@juntada/game-<id>/engine`.

### Receta para cada juego (A3.1 a A3.11) `[SDD-LITE]`

1. `git mv apps/server/src/games/<id>/engine.ts packages/games/<id>/src/engine.ts`.
2. Ajustar sus imports: `GameEngine` y `ENGINE_ERRORS` desde `@juntada/game-engine`; tipos desde `@juntada/protocol`; reglas desde `./index`.
3. En `package.json` del paquete, agregar `exports["./engine"]`.
4. `git mv apps/server/test/<id> packages/games/<id>/test` y arreglar sus imports.
5. Actualizar `apps/server/src/games/registry.ts` para importar del paquete.
6. Compuertas en verde, **incluida la cobertura y `pnpm typecheck:packages`**; la cantidad de tests del servidor más la de `packages/` debe seguir sumando lo mismo que en la línea base. Pull request.

Orden sugerido: tateti, limon-limon, quien-soy, torneo-futbol, sintonia, color-correcto, ruleta (**no tiene paquete previo: crearlo acá**), rayado-libre, tutifruti (el del acople), impostor, recamara.

### A3.12 Cierre `[DIRECTO]`

- `registry.ts` → `apps/server/src/runtime/gameRegistry.ts` (se mueve en A4.2; acá solo dejarlo importando de paquetes).
- Borrar `apps/server/src/games/` si queda vacío y `engineTypes.ts` (ya reexportaba desde `game-engine`).

### A3.13 Reescribir los skills de juegos **[PLAN]** `[DIRECTO]`

**Por qué ahora y no al final:** los skills se activan solos ("SIEMPRE que se toque...") y le dicen a Claude cómo debe ser un juego. Si quedan describiendo la estructura vieja, en cuanto se termine A3 empujarían a Claude a recrearla. Hay que actualizarlos apenas la estructura de juegos queda definida.

- **Skills:** `nuevo-juego-frontend` y `assets-imagenes-juego`, más la sección de juegos de `.claude/skills/CLAUDE.md`.
- **Hacer** (ver "Cómo se reescribe un skill" más abajo): escribir el plan de cambios por skill y esperar aprobación; después reescribir.
  - `nuevo-juego-frontend`: un juego pasa a ser **un paquete** `packages/games/<id>/` (`src/index.ts` con reglas puras que corren en el navegador, `src/engine.ts` con el motor del servidor, `exports` `.` y `./engine`, tests con `node:test`) más la pantalla en `apps/web`. Incluir cómo se registra el motor en `gameRegistry` y la regla de que la web nunca importa `*/engine`.
  - `assets-imagenes-juego`: nueva ubicación de los assets; mantener la conversión a webp tal cual.
- **Verificar:** las rutas y comandos que citan los skills existen de verdad (`ls`, `pnpm --filter ... test`), y que la `description` de cada skill menciona las rutas nuevas.

### Cómo se reescribe un skill (vale para A3.13, A4.7, A5.4 y A7.1)

1. **Leer el `SKILL.md` completo** y listar qué dice que es obsoleto: rutas, estructura, comandos, ejemplos "vivos" y la `description` (es lo que decide cuándo se activa).
2. **Conservar** los principios que siguen valiendo (seguridad, a11y, DRY, tests desde el primer commit, no abstracciones especulativas) y el historial de deuda ya resuelta; **actualizar** la estructura y las rutas.
3. **Mantener la regla "migrar de paso" tal como está para la Fase J**, pero agregar al principio de cada skill una nota: _"Durante la migración de carpetas (ver `docs/PLAN_MIGRACION.md`) no se limpia de paso: solo se mueve."_ Esa nota se saca al cerrar la Fase A.
4. **No tocar** las reglas de commits, push y PR de `.claude/skills/CLAUDE.md` (regla 9 a 12 de este plan).
5. Usar el skill `skill-creator` si está disponible, o editar a mano; en ambos casos la `description` debe seguir siendo corta y concreta.
6. El cambio de skills va en **su propio commit** (`docs(skills): ...`), separado de cualquier movimiento de archivos.

## A3b. Turborepo y CI más rápido **[PLAN]** `[SDD-LITE]`

**Qué es y por qué:** Turborepo corre las tareas del monorepo (probar, compilar, revisar) en el orden correcto, en paralelo, y **recuerda los resultados**: si un paquete no cambió, no repite el trabajo. El CI hoy tarda, y con más paquetes tardaría más.

- **A3b.1** Instalar `turbo`, crear `turbo.json` con las tareas `build`, `typecheck`, `test` y `lint`. Definir dependencias entre tareas: el `build` de `@juntada/web` antes del `test` de `@juntada/server` (hoy lo respeta el orden manual del CI porque `ogRoutes.test.ts` lee `dist/index.html`). Asegurar que cada paquete tenga los scripts que Turborepo va a llamar. Agregar `.turbo/` al `.gitignore`. Actualizar `verify` para usar `turbo run`.
- **A3b.2** Reescribir `.github/workflows/ci.yml`: trabajos en **paralelo** (lint y formato, typecheck, tests) y caché de `.turbo` con `actions/cache`. Medir antes y después contra la línea base de A0.1 y anotar los tiempos.
- **Verificar:** el CI pasa en verde, y una segunda ejecución sin cambios es notablemente más rápida.
- **Cuidado:** `ci.yml` exige el permiso `workflow` para editarse; si no se puede, dejar el cambio preparado y avisar al dueño.

## A4. Interior del servidor **[PLAN]** `[DIRECTO (con plan previo)]`

**Qué pasa:** se ordena `apps/server/src/` según la estructura objetivo. Solo se mueven archivos; los `require("../../..")` se corrigen por rutas relativas nuevas.

| Ítem | Movimiento                                                                                                                                                                                                                                                                                                                                                                            |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| A4.1 | `env.ts`, `logger.ts`, `sentry.ts`, `db/`, `state/persistence.ts` → `infrastructure/`                                                                                                                                                                                                                                                                                                 |
| A4.2 | `state/roomStore.ts` → `runtime/`; `games/registry.ts` → `runtime/gameRegistry.ts`                                                                                                                                                                                                                                                                                                    |
| A4.3 | `auth/` → `modules/auth/`                                                                                                                                                                                                                                                                                                                                                             |
| A4.4 | `rooms/` → `modules/rooms/` y `modules/groups/` (solo `groupService.ts`; los handlers de `ws/` se quedan)                                                                                                                                                                                                                                                                             |
| A4.5 | `ws/` → `realtime/`                                                                                                                                                                                                                                                                                                                                                                   |
| A4.6 | `server.ts` → `src/main.ts`; actualizar `package.json` (`start`, `dev`), `render.yaml` y el Dockerfile futuro                                                                                                                                                                                                                                                                         |
| A4.7 | **Reescribir el skill `backend-arquitectura`** (y la sección de backend de `.claude/skills/CLAUDE.md`) `[PLAN]`: la estructura pasa a `infrastructure/ runtime/ modules/ realtime/`, los motores viven en `packages/games/*`, el patrón de referencia `auth/` ahora es `modules/auth/`. Mantener los principios y la lista de deuda ya resuelta. Receta: "Cómo se reescribe un skill" |

- **Por qué en seis ítems de mudanza (A4.1 a A4.6, más el skill en A4.7):** cada carpeta es un movimiento mecánico distinto y los `require` circulares de este servidor se rompen fácil. Moviendo de a una, el error es siempre local.
- **Cuidado crítico:** `persistence.ts`, `roomService.ts`, `ws/shared.ts` y otros se requieren entre sí **en un orden particular** (algunos `require` están dentro de funciones o al final para evitar ciclos). **No cambiar el orden de los `require` ni convertirlos a `import`.** Solo corregir la ruta.
- **Verificar:** tests del servidor en verde, y el servidor arranca (`pnpm dev:backend`) y acepta una conexión WebSocket.

## A5. Interior de la web **[PLAN si es necesario]** `[DIRECTO]`

**Qué pasa:** se ordena `apps/web/src/`. Los juegos (`games/`) **no se tocan**.

| Ítem | Movimiento                                                                                                                                                                                                                                                                                                                                                               |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A5.1 | `components/`, `hooks/`, `theme/`, `utils/`, `types/`, `test/` → `shared/`                                                                                                                                                                                                                                                                                               |
| A5.2 | `features/multiplayer/services/*` → `net/`                                                                                                                                                                                                                                                                                                                               |
| A5.3 | `App.tsx`, `RootLayout.tsx`, `routes.tsx`, `routing/`, `main.tsx` → `app/` (ajustar la entrada `index.html`)                                                                                                                                                                                                                                                             |
| A5.4 | **Reescribir los skills `frontend-deuda-tecnica` y `frontend-seguridad-a11y`** (y la sección de frontend de `.claude/skills/CLAUDE.md`) `[PLAN]`: rutas `shared/`, `net/`, `app/`; lógica pura en `packages/games/<id>`; imports entre juegos alineados con las reglas de A6. Mantener los chequeos de Tailwind, XSS, ARIA y `any`. Receta: "Cómo se reescribe un skill" |

- **Cuidado:** hay cientos de imports relativos que cambian. El typecheck (`tsc`) los encuentra todos; hacerlo en tandas, corriendo el typecheck a menudo. No introducir alias de importación (D-06).
- **Verificar:** typecheck, tests, build y `pnpm test:visual` sin regenerar capturas.

## A6. Reglas automáticas de dependencias `[SDD-LITE (A6.1) y DIRECTO (A6.2)]`

- **A6.1** Instalar `dependency-cruiser` y configurar las reglas de la sección 7 (incluida la que prohíbe que `apps/web` importe cualquier `.../engine`). Registrar las **violaciones existentes** como excepciones documentadas (por ejemplo, la de D-03 si se decidió dejarla). **No arreglar violaciones en este ítem**, solo listarlas.
- **A6.2** Agregar `pnpm deps:check` al CI y a `verify`. Debe fallar ante una violación nueva.

## A7. Cierre de la Fase A `[DIRECTO (A7.1) y MANUAL (A7.2, A7.3)]`

- **A7.1** Actualizar la documentación a la estructura nueva: `README.md`, `packages/README.md`, los READMEs de `apps/server/src/*`, `docs/*`, `.claude/skills/*` y `CLAUDE.md`. Solo rutas y descripciones. **Los skills ya se reescribieron en A3.13, A4.7 y A5.4**; acá se hace la **revisión final**: leer los cinco `SKILL.md` y `.claude/skills/CLAUDE.md` de punta a punta, comprobar que ninguno cita una ruta o comando inexistente, quitar la nota "durante la migración no se limpia de paso", y confirmar que las reglas de commits, push y PR siguen intactas. Referencia de qué cambia en cada skill (por si algún ítem anterior lo dejó incompleto):
  - `nuevo-juego-frontend`: describe un juego como `frontend/src/games/<id>/` + `backend/src/games/<id>/` + `backend/test/<id>/`. Pasa a ser **un paquete** `packages/games/<id>/` (`src/index.ts` reglas, `src/engine.ts` motor, `exports` `.` y `./engine`) más la parte de pantalla en `apps/web`.
  - `backend-arquitectura`: la estructura `http/ ws/ state/ games/ rooms/ auth/` pasa a `infrastructure/ runtime/ modules/ realtime/`; los motores ya no viven en el servidor.
  - `frontend-deuda-tecnica`: la regla "lógica pura en `packages/@juntada/*`" y los imports entre juegos se alinean con `packages/games/<id>` y con las reglas de `dependency-cruiser` (A6).
  - `assets-imagenes-juego`: ruta de los assets según donde queden las pantallas de cada juego en `apps/web`.
  - `.claude/skills/CLAUDE.md`: sección de organización de archivos, cobertura (los umbrales 94/79/86 se re-apuntan en A3) y la regla de commits, que **no se toca**.
- **A7.2** **[MANUAL]** Prueba manual completa en `staging` y E2E en local.
- **A7.3** **[MANUAL]** Decidir cuándo promover `staging` a `main` (producción). **No es parte de la Fase A.** No se promueve hasta que también se hayan hecho al menos B y C (entornos separados y Fly), y el dueño lo decida.

---

# Fases siguientes (resumen)

**Modo de ejecución de las fases B a J: `[SDD-COMPLETO]`** (ocho fases de Gentle AI, ver 6b), salvo las partes **[MANUAL]**.

Cada una se detalla en un **mini-plan** al llegar a ella: Claude Code lo escribe, el dueño lo aprueba y recién ahí se empieza. Dependencias: B y C van juntas; D después de C; D2 después de D; E antes de G; H antes de abrir salas públicas.

| Fase                               | Qué                                                                                                                                                                                                                                                       | Notas importantes                                                                                                                         |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| **B. Entornos separados**          | Base de datos, Redis y claves JWT propias en `staging` y en producción                                                                                                                                                                                    | **[MANUAL]**: crear los proyectos y cargar los secretos. Migraciones primero en staging. Backup de la base de producción antes de tocarla |
| **C. Docker y Fly.io**             | `Dockerfile` multi-etapa con pnpm, `docker-compose` local (Postgres + Redis), `fly.toml` en São Paulo siempre encendido; se prueba primero en staging                                                                                                     | **[MANUAL]**: cuenta de Fly, secretos, dominio. Revisar `trust proxy`, `/health` y el WebSocket                                           |
| **D. Persistencia y protocolo**    | Copia periódica a Redis **solo si hubo cambios**, sin guardar si no hay salas, guardar al apagar; versión del protocolo en el handshake                                                                                                                   | No guardar en cada acción: se cuida el plan gratis                                                                                        |
| **D2. Fastify + Socket.IO**        | Reemplazar Express + `ws` en `realtime/` y `http/`; el cliente cambia en `net/`                                                                                                                                                                           | Los tests de reconexión y los E2E son la red de seguridad                                                                                 |
| **E. Invitados**                   | Usuario invitado real convertible a cuenta; Turnstile; limpieza de invitados inactivos                                                                                                                                                                    | Hoy toda la app está detrás del login (`if (!user) return <AuthScreen />`)                                                                |
| **F. Sitio (`apps/site`)**         | Next.js estático, una página por juego, sitemap, datos estructurados, Search Console; paquete `design-tokens` compartido; sitio en `tudominio.com`, juego en `app.tudominio.com`                                                                          | **[MANUAL]**: dominio y DNS. Dos frontends separados a propósito                                                                          |
| **G. Social y salas públicas**     | Lista de salas públicas, partida rápida, amigos, presencia; separar el chat en `modules/chat` (D-05)                                                                                                                                                      | Antes: H (moderación)                                                                                                                     |
| **H. Moderación**                  | Filtros de nombre y chat, reportes, silenciar, expulsar, baneos                                                                                                                                                                                           | Obligatoria antes de abrir salas públicas                                                                                                 |
| **I. Contrato para juegos nuevos** | Reglas puras que devuelven **eventos** (para animar en 3D) y modo de tiempo continuo para juegos de acción; solo para juegos nuevos                                                                                                                       | Para el juego de cartas 3D y el de carreras                                                                                               |
| **J. Limpieza continua**           | `require` → `import` (con cuidado de ciclos), estilos a Tailwind (74 archivos con `style={{}}`, 27 `.css`; empezar por Recámara e Impostor), dividir archivos grandes cuando se toquen, E2E y cobertura en el CI, chequeo que impida que la deuda aumente | Siempre sobre lo que se toque; nunca mezclar con una mudanza                                                                              |

---

## 9. Qué NO hacer (resumen)

- No tocar `main`.
- No mezclar mover con cambiar lógica.
- No convertir `require` a `import` en la Fase A.
- No convertir tests de Node a Vitest.
- No regenerar capturas visuales para "hacer pasar" un test.
- No renombrar paquetes y mover carpetas en el mismo ítem.
- No trabajar dos ítems de la Fase A a la vez.
- No mergear un pull request sin que el dueño lo revise.
- No inventar decisiones: preguntar.
