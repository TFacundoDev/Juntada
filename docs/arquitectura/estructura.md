# Estructura del monorepo

```
apps/
├── web/          Next.js — landing (SEO) + app de juegos
├── api/          NestJS — monolito modular por contextos (cuentas, estadisticas, social)
└── realtime/     Colyseus — salas y partidas en vivo
packages/
├── protocol/     Contrato entre apps: esquemas Zod de mensajes, DTOs, eventos y la interfaz Motor
├── engines/
│   └── <juego>/  Reglas puras de cada juego (sin React, sin red, sin timers)
├── games/
│   └── <juego>/  UI de cada juego (React), cargada de forma diferida por web
├── game-kit/     Piezas comunes de juego (lobby, scoreboard, timer), GameSession y sesión local (ADR 0018)
├── ui/           Sistema de diseño: tokens y componentes base
└── config/       tsconfig, eslint, vitest compartidos
docs/
├── adr/          Decisiones de arquitectura (índice en README.md)
├── arquitectura/ Estructura, frontend, patrones, buenas prácticas, resumen
├── disenos/      Mockups de Facu por juego
├── aprendizaje/  Guías de estudio de cada PR
├── referencias/  Referencias visuales de juegos del proyecto viejo
└── *.md          agentes, scrum, migracion, trabajo-programado
legacy/           Código viejo, solo referencia (se borra al terminar la migración)
.claude/          Skills, subagentes y plugins del proyecto
.github/          CI, template de PR, CODEOWNERS
docker-compose.yml  Postgres, Redis y Mailpit para desarrollo (ADR 0026)
CLAUDE.md         Orquestador de agentes
```

Dentro de `apps/web/src`: `app/` (rutas), `features/<feature>/`, `lib/`,
`realtime/` (ADR 0021). Dentro de cada juego: ADR 0024.

## Reglas de dependencia

Las flechas indican "puede importar de". Todo lo que no aparece está prohibido
y se controla con lint (`eslint-plugin-boundaries` o similar).

| Package              | Puede importar de                                  |
| -------------------- | -------------------------------------------------- |
| `engines/<juego>`    | `protocol` (solo tipos). **Nada más.**             |
| `games/<juego>`      | `engines/<mismo juego>`, `protocol`, `game-kit`, `ui` |
| `game-kit`           | `protocol`, `ui`                                   |
| `ui`                 | nada interno                                       |
| `apps/web`           | `games/*` (solo por import diferido), `game-kit`, `ui`, `protocol` |
| `apps/realtime`      | `engines/*`, `protocol`                            |
| `apps/api`           | `protocol`                                         |

- Un juego **nunca** importa de otro juego.
- `apps/*` nunca se importan entre sí: se comunican por red.
- Si dos juegos necesitan lo mismo, va a `game-kit` (UI) o a un package
  compartido nuevo con su ADR, recién cuando exista la necesidad real.

## Anatomía de un juego

```
packages/engines/tateti/
├── src/
│   ├── state.ts      tipo del estado + estado inicial
│   ├── actions.ts    acciones posibles (unión discriminada)
│   ├── reducer.ts    (estado, acción) → nuevo estado | error
│   ├── selectors.ts  lecturas derivadas (ganador, turno, vista por jugador)
│   └── index.ts
└── src/__tests__/

packages/games/tateti/
└── src/  componentes, hooks de UI, assets, index.tsx (export default del juego)

apps/realtime/src/rooms/tateti/
├── TatetiRoom.ts     ciclo de vida de la sala, delega en el motor
└── TatetiState.ts    schema de Colyseus (proyección del estado del motor)
```

Arquitectura del frontend en detalle: `docs/arquitectura/frontend.md`.
