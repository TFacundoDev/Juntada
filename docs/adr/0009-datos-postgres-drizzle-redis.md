# 0009 — Postgres + Drizzle y Redis

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Hay dos tipos de datos: permanentes y relacionales (usuarios, estadísticas,
grupos de amigos) y efímeros (salas en curso, presencia entre instancias).

## Decisión

- **Postgres** para lo permanente, con **Drizzle** como ORM y migraciones
  versionadas en el repo. Solo la api accede a Postgres.
- **Redis** para lo efímero: driver/presence de Colyseus al escalar, rate
  limiting compartido y caché.

## Alternativas consideradas

- **Prisma** — muy popular, pero más pesado y con su propio lenguaje de schema; Drizzle es TypeScript puro y más cercano a SQL.
- **TypeORM** — integrado con Nest, pero con historial de bugs y menos tipado.
- **Usar Redis como base permanente** — no está diseñado para datos relacionales.

## Consecuencias

- Positivas: SQL tipado, migraciones revisables, cada almacenamiento hace un solo trabajo.
- Negativas: dos servicios de datos para operar.
