# Resumen de decisiones de Juntada V2

Una página para entender todo el proyecto. El detalle y los motivos de cada
punto están en su ADR (`docs/adr/`).

## Qué estamos construyendo

Una plataforma de juegos multijugador (simples, 2D y 3D) que se juega online
en salas privadas o públicas, en un solo celular sin internet, y que se puede
instalar como app. Se reescribe desde cero en la rama `refactor/base-v2` (0002).

## Stack

| Parte | Tecnología | ADR |
| --- | --- | --- |
| Lenguaje | TypeScript en todo | 0003 |
| Monorepo | pnpm + Turborepo | 0004 |
| Web (landing + juegos) | Next.js, una sola app con route groups | 0008 |
| Estilos | Tailwind CSS + shadcn/ui + tokens | 0017 |
| Api (cuentas, estadísticas) | NestJS 12 con NodeAdapter | 0015 |
| Servidor de juego | Colyseus | 0007 |
| Contrato entre apps | Zod en `packages/protocol` | — |
| Datos | Postgres + Drizzle (permanente), Redis (efímero) | 0009 |
| Auth | Paquetes oficiales de Nest | 0016 |
| Deploy | Vercel (web) + Fly.io (api y realtime) | 0010 |
| Tests | Vitest, fast-check, Playwright | 0022 |
| CI/CD y contenedores | GitHub Actions + Docker | 0023, 0026 |

## Arquitectura general

- **Patrón Lichess** (0005): dos servidores separados. `api` para HTTP y datos; `realtime` para las partidas en vivo.
- **Api: Clean Architecture** (0013) en cada módulo: domain → application → adapters → infrastructure.
- **Api: monolito modular** (0014): contextos (`cuentas`, `estadisticas`, `social`) dueños de sus tablas, que se comunican por **eventos de dominio** (`PartidaTerminada`). Sin microservicios.
- **Motores de juego puros** en `packages/engines`: las reglas son funciones sin red ni React, que corren igual en el servidor y en el navegador.
- **Salas delgadas** en Colyseus: validan, llaman al motor y sincronizan el estado. La información secreta se filtra por jugador.

## Arquitectura del frontend

Ver `docs/arquitectura/frontend.md`. En corto:

- Next.js con `(landing)` (servidor, SEO) y `(juego)` (cliente).
- Cada juego es un package con un `GameModule` y se carga solo cuando se juega.
- `apps/web` organizado por features; estado: TanStack Query (api), GameSession (partida), URL, React (UI). Sin Zustand por ahora (0021).
- Cada juego: `Juego.tsx` elige pantalla por fase, componentes presentacionales, `useAcciones` tipado; lobby y revancha son de la plataforma (0024).
- Tailwind por defecto; CSS Modules solo para keyframes, selectores complejos o terceros; nunca valores sueltos (0025).
- La UI de un juego habla con una **`GameSession`** (0018) y no sabe si la partida es online o local.
- `game-kit` tiene las piezas comunes (lobby, scoreboard, timer); `ui`, el sistema de diseño.
- 2D/3D con su motor gráfico (react-three-fiber, PixiJS) fuera del ciclo de React.

## Modos de juego (0018, 0019)

| Necesidad | Cómo se resuelve |
| --- | --- |
| Salas privadas | Sala de Colyseus oculta, se entra con código corto o link; el creador es anfitrión |
| Buscar salas públicas | Matchmaker + `LobbyRoom` de Colyseus listan salas en vivo; "jugar rápido" |
| Jugar en un solo celular | Sesión local: el motor corre en el navegador, sin servidor; pantalla "pasá el celular" para info oculta |
| Cuentas e invitados | Login con cuenta o entrada como invitado con nombre |

## App instalable (0020)

1. **PWA** primero: se instala desde el navegador en celular y PC, y el modo local funciona sin internet.
2. **Escritorio:** envolver la misma web con **Tauri** (preferido, más liviano) o Electron.
3. **Tiendas móviles:** envolver la web con Capacitor.

Todo sale de la misma base de código.

## Calidad (0022, 0023)

- Tests unitarios (mayoría), de integración y pocos E2E; cobertura mínima 90 % en motores, 80 % en protocol y application.
- CI en GitHub Actions con Turborepo `--affected`; ramas protegidas; previews en Vercel y deploy de la V2 solo a `staging` (desde HU-14).

## Docker y entornos (0026, 0027)

- Desarrollo: Docker Compose con Postgres, Redis y Mailpit; las apps corren con `pnpm dev`.
- Despliegue: Dockerfile multi-stage por app de servidor (api, realtime) para Fly; la web va a Vercel.
- Entornos local, preview y staging; ramas `tarea/*` → `refactor/base-v2` → `staging`. **`main` no se toca** (0028).
- `.env.example` por app, validado con Zod al arrancar; versiones de Node y pnpm fijadas.

## Forma de trabajo

- **ADR** por cada decisión (0001), en `docs/adr/`.
- **Scrum** con historias de usuario y tareas técnicas (`docs/scrum.md`), sprints de 4 semanas en Trello (Sprint 1: 20/12 – 17/01).
- **Agentes:** `CLAUDE.md` decide flujo y skills; Superpowers como flujo base (0011); límites en `docs/agentes.md`.
- **Trabajo programado** cada 3 días desde el 20/12/2026: una tarea técnica → un PR con guía de estudio. Sin merge de Facu no se avanza (`docs/trabajo-programado.md`).
- **Migración primero** (`docs/migracion.md`): paridad con lo que funciona hoy, cada juego con rediseño visual a partir de mockups de Facu; las funcionalidades nuevas van después.

## Pendiente de decidir

- App de escritorio: Tauri vs Electron (más adelante).
- Observabilidad, almacenamiento de assets y motores gráficos (cada uno con su ADR).
