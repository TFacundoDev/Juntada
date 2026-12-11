# Architecture Decision Records (ADR)

Un ADR registra **una** decisión de arquitectura: el contexto, qué se eligió,
qué se descartó y qué consecuencias trae. Sirve para que cualquiera (vos dentro
de un año, o un agente) entienda _por qué_ el código es como es.

## Reglas

- Un archivo por decisión: `NNNN-titulo-en-kebab-case.md`, numeración correlativa.
- Formato: [`0000-plantilla.md`](0000-plantilla.md) (basado en MADR).
- **Un ADR aceptado no se edita.** Si la decisión cambia, se escribe uno nuevo
  con estado `Reemplaza a NNNN` y al viejo se le cambia solo el estado a
  `Reemplazado por NNNN`.
- Se escribe **antes** de implementar, no después.
- Ninguna dependencia nueva, servicio externo o cambio de límites entre
  módulos entra sin su ADR.

## Índice

| #    | Decisión                                              | Estado   |
| ---- | ----------------------------------------------------- | -------- |
| 0001 | [Registrar decisiones con ADR](0001-registrar-decisiones-con-adr.md) | Aceptado |
| 0002 | [Refactorización total en una rama](0002-refactorizacion-total-en-rama.md) | Aceptado |
| 0003 | [TypeScript de punta a punta](0003-typescript-de-punta-a-punta.md) | Aceptado |
| 0004 | [Monorepo con pnpm y Turborepo](0004-monorepo-pnpm-turborepo.md) | Aceptado |
| 0005 | [Separar api y realtime (patrón Lichess)](0005-separar-api-y-realtime.md) | Aceptado |
| 0006 | [NestJS para la api](0006-nestjs-para-la-api.md)       | Reemplazado por 0015 |
| 0007 | [Colyseus para el servidor de juego](0007-colyseus-para-realtime.md) | Aceptado |
| 0008 | [Una sola app Next.js para landing y juegos](0008-nextjs-app-web-unica.md) | Aceptado |
| 0009 | [Postgres + Drizzle y Redis](0009-datos-postgres-drizzle-redis.md) | Aceptado |
| 0010 | [Despliegue en Vercel y Fly.io](0010-despliegue-vercel-fly.md) | Aceptado |
| 0011 | [Flujo de agentes con Superpowers](0011-flujo-de-agentes-superpowers.md) | Aceptado |
| 0012 | [Arquitectura hexagonal en api y realtime](0012-arquitectura-hexagonal.md) | Reemplazado por 0013 |
| 0013 | [Clean Architecture en la api](0013-clean-architecture-en-la-api.md) | Aceptado |
| 0014 | [Monolito modular con contextos y eventos](0014-monolito-modular-con-eventos.md) | Aceptado |
| 0015 | [NestJS con NodeAdapter](0015-nestjs-con-node-adapter.md) | Aceptado |
| 0016 | [Autenticación con los paquetes oficiales de Nest](0016-autenticacion-con-paquetes-oficiales-de-nest.md) | Propuesto |

## Decisiones pendientes (necesitan su ADR antes de implementarse)

- Autenticación: propuesta en ADR 0016, falta aprobarla.
- Estilos y sistema de diseño (Tailwind + shadcn/ui, tokens compartidos).
- Motores gráficos por tipo de juego (react-three-fiber, PixiJS) y física.
- Observabilidad (Pino, OpenTelemetry, Sentry, o NestJS Observe para la api).
- Almacenamiento de assets pesados (Cloudflare R2 vs Supabase Storage).
