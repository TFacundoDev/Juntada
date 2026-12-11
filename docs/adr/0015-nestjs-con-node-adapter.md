# 0015 — NestJS con NodeAdapter

- **Estado:** Aceptado — Reemplaza a 0006
- **Fecha:** 2026-12-11

## Contexto

El ADR 0006 eligió NestJS sobre el adaptador de Fastify por rendimiento. Las
skills oficiales de NestJS (para Nest 12) indican que desde la versión 12.3
existe `NodeAdapter` (`@nestjs/platform-node`), que en los benchmarks de Nest
da más pedidos por segundo que Express y que Fastify, y es compatible con la
mayoría del middleware de Express. La api no depende de plugins de Fastify.

## Decisión

`apps/api` usa **NestJS 12 con `NodeAdapter`**, organizada según ADR 0013 y 0014.
Los tests e2e crean la app con el mismo adaptador.

## Alternativas consideradas

- **Fastify (0006)** — algo más lento que `NodeAdapter` según Nest; solo conviene si se necesitan plugins de Fastify.
- **Express** — el más lento; solo si se usan APIs que `NodeAdapter` no implementa (`res.render()`, `res.download()`).

## Consecuencias

- Positivas: el adaptador más rápido y recomendado por el propio framework, sin depender de un ecosistema de plugins.
- Negativas: adaptador más nuevo, con menos ejemplos en internet que Express o Fastify.
- Reconsiderar si se necesita un plugin propio de Fastify.
