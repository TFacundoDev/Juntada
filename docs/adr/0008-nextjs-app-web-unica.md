# 0008 — Una sola app Next.js para landing y juegos

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Se necesita una landing con buen SEO y una app de juegos muy variada: juegos
simples (cartas, preguntas), 2D rápidos y 3D con aspiración de realismo. El
realismo depende del motor gráfico, no del framework web.

## Decisión

Una sola app Next.js (App Router) en `apps/web`, con dos _route groups_:

- `app/(landing)/` — páginas públicas, renderizadas en servidor.
- `app/(juego)/` — la app de juegos, como componentes de cliente.

Cada juego vive en su propio package y se carga de forma diferida
(`next/dynamic`), así nadie descarga el código ni los assets de un juego que
no juega. Los juegos 3D/2D usan su motor (react-three-fiber, PixiJS) dentro de
un componente de cliente.

## Alternativas consideradas

- **Next para la landing + Vite para los juegos** — servidor de desarrollo más
  rápido, pero dos apps, dos deploys y configuración duplicada.
- **Solo Vite** — pierde el renderizado en servidor para SEO.

## Consecuencias

- Positivas: un proyecto, un deploy, rutas y layouts separados por carpeta.
- Negativas: hay que dominar la frontera servidor/cliente (`"use client"`); el
  servidor de desarrollo es algo más lento que Vite.
- Reconsiderar si un juego pesado tiene problemas medibles dentro de Next.
