# 0006 — NestJS para la api

- **Estado:** Reemplazado por 0015
- **Fecha:** 2026-12-11

## Contexto

La api crecerá en módulos (usuarios, auth, estadísticas, grupos). Se prefieren
herramientas probadas que impongan estructura, en vez de diseñar la estructura a mano.

## Decisión

NestJS sobre el adaptador de **Fastify**, organizado por módulos de dominio.

## Alternativas consideradas

- **Fastify solo** — más liviano, pero la estructura (módulos, inyección de dependencias) habría que inventarla.
- **Hono** — excelente para edge, menos pensado para un backend con base de datos y muchos módulos.
- **Express** — el más lento y el que menos estructura da.

## Consecuencias

- Positivas: estructura estándar (módulos, controladores, servicios, guards),
  inyección de dependencias que facilita tests, muy pedido en el mercado.
- Negativas: más conceptos que aprender (decoradores, providers) y arranque más lento.
