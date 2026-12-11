# Juntada — orquestador para agentes

Plataforma web de juegos multijugador. Rama de trabajo: `refactor/base-v2`
(reescritura total, ADR 0002). El código viejo es solo referencia.

Este archivo decide **qué leer y qué skill cargar** según la tarea. No repite
el contenido de las skills: las enruta.

## 1. Siempre, al empezar

1. Identificar qué partes toca la tarea (tabla de la sección 3).
2. Leer `docs/adr/README.md` si la tarea implica una decisión o una dependencia.
3. Elegir el flujo (sección 2) y cargar las skills de la sección 3.

## 2. Flujo según el tamaño de la tarea

| Tarea | Flujo |
| --- | --- |
| Trivial (typo, texto, un valor) | Hacerla y verificar. Sin plan. |
| Chica (un archivo o una función, sin decisiones) | Test primero → implementar → verificar. |
| Mediana o grande (varios archivos, feature nueva) | Superpowers: `brainstorming` → `writing-plans` → `test-driven-development` → subagente `revisor` → `verification-before-completion`. |
| Implica una decisión de arquitectura o dependencia nueva | Antes que nada: skill `escribir-adr` y aprobación de Facu. |
| Bug | Superpowers `systematic-debugging`; test que reproduce el bug antes del arreglo. |
| Primera vez que se usa un patrón o una librería en el proyecto | Además, skill `modo-mentor`. |

Límites y cuándo parar: `docs/agentes.md`.

## 3. Ruteo de skills por contexto

| Si la tarea toca… | Cargar (en este orden) |
| --- | --- |
| `packages/engines/*` (reglas de un juego) | `motor-de-juego`, `testing` |
| `packages/protocol` (mensajes, DTOs, eventos, errores) | `protocolo` |
| `apps/realtime` (salas) | `realtime-colyseus`, `motor-de-juego` si cambia una regla |
| `apps/api` (cualquier cosa) | `api-nest` → `nestjs` + la `nestjs-*` del tema |
| · base de datos o migraciones | + `nestjs-data` |
| · login, sesiones, permisos | + `nestjs-auth` |
| · config, logs, health, rate limit, deploy | + `nestjs-production` |
| · tests de la api | + `nestjs-testing`, `testing` |
| `apps/web`, `packages/games`, `packages/game-kit`, `packages/ui` | `web-next`, `vercel-react-best-practices` |
| · componentes reutilizables o API de componentes | + `vercel-composition-patterns` |
| · UI nueva o rediseño visual | + `frontend-design` (si está disponible) |
| Un juego completo, nuevo o migrado | `nuevo-juego` (orquesta las anteriores) |
| Una pieza repetida (caso de uso, endpoint, evento, sala, pantalla, migración) | `recetas-implementacion` + la skill de su parte |
| Tests en general o cierre de tarea | `testing` |
| Abrir o actualizar un PR, o explicar un cambio a Facu | `guia-de-estudio` |
| Infra: Docker, CI (`.github/`), entornos, deploy | leer ADR 0023, 0026, 0027 y 0028 + `testing`; `nestjs-production` si toca la api |
| Una decisión, dependencia o servicio externo | `escribir-adr` |

Cualquier librería externa: consultar su documentación de la versión instalada
con **Context7** antes de escribir código contra su API. No escribir APIs de memoria.

Referencia, solo cuando haga falta: `docs/arquitectura/estructura.md` (carpetas
y dependencias), `frontend.md`, `patrones.md`, `buenas-practicas.md`, `resumen.md`.

## 4. Precedencia cuando algo choca

1. Lo que Facu dice en el chat.
2. Este archivo y `docs/agentes.md`.
3. ADRs aceptados.
4. Skills propias (`api-nest`, `web-next`, …).
5. Skills externas (`nestjs-*`, `vercel-*`) y plugins (Superpowers). Los choques
   conocidos y su resolución están en `.claude/skills/EXTERNAS.md`.

## 5. Stack (no cambiar sin ADR)

TypeScript estricto · pnpm + Turborepo · Next.js con Tailwind, shadcn/ui y
TanStack Query (web) · NestJS 12 con NodeAdapter, Clean Architecture y monolito
modular (api) · Colyseus (realtime) · Zod (protocol) · Postgres + Drizzle ·
Redis · Vitest · Playwright · Docker · GitHub Actions. Resumen: `docs/arquitectura/resumen.md`.

## 6. Reglas que no se negocian

- **`main` no se toca nunca** (ni push, ni PR, ni merge, ni deploy). La V2 llega como mucho a `staging` (ADR 0028).
- Nunca push, PR, merge ni dependencias nuevas sin permiso explícito, salvo lo
  que permite `docs/trabajo-programado.md` a la tarea programada (rama + PR, nunca merge).
- Las reglas de juego van en `packages/engines/<juego>`, puras y testeadas.
- Todo dato que entra por red se valida con Zod en el borde.
- Un juego nunca importa de otro; las apps no se importan entre sí; un contexto no lee tablas de otro.
- Antes de dar algo por terminado: lint, typecheck y tests en verde, con la salida mostrada.

## 7. Commits y PRs

- Commits locales: solo con permiso. Aprobar un plan de Superpowers cuenta como
  permiso para los commits de ese plan, en la rama de la tarea. Push, PR y merge
  siempre se piden aparte.
- Conventional commits en español: `tipo(scope): resumen en minúscula sin punto`.
  Tipos: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `chore`.
  Esto reemplaza los mensajes en inglés de los ejemplos de Superpowers.
- Autor: Facu. **Sin** `Co-Authored-By` ni menciones a Claude.
- El cuerpo explica el _por qué_.
- PRs con el template de `.github/pull_request_template.md`, en español, con
  el checklist reflejando lo que realmente se verificó.
- Specs y planes de Superpowers se guardan donde indica el plugin (`docs/superpowers/`).

## 8. Trabajo programado

Si esta sesión la inició la tarea programada (avanzar una tarjeta de Trello),
seguir `docs/trabajo-programado.md` además de este archivo. Formato de historias: `docs/scrum.md`.
Prioridades y reglas de migración (paridad primero, mockups de Facu antes de cada pantalla): `docs/migracion.md`.
