# 0028 — `main` no se toca: la V2 llega como mucho a `staging`

- **Estado:** Aceptado · Reemplaza la parte de ramas y despliegue de 0023 y 0027
- **Fecha:** 2026-12-11

## Contexto

Los ADRs 0023 y 0027 planteaban, después de la salida, mergear a `main` y
desplegar producción desde ahí. Facu decidió que todo el trabajo de la V2 se
hace en ramas aparte y que `main` (la versión que hoy usan los jugadores) no
se toca dentro de este proceso.

## Decisión

- Todo el trabajo va en `tarea/*` → PR a `refactor/base-v2`.
- Para ver la V2 funcionando online, `refactor/base-v2` se lleva a **`staging`**,
  que es el único entorno desplegado de la V2 (Vercel + Fly.io).
- **Nadie dentro de este proceso toca `main`:** ni agentes, ni la tarea
  programada, ni el CD. No hay merges, pushes, PRs hacia `main` ni despliegues
  automáticos desde `main`.
- Si algún día la V2 reemplaza a `main`, es una decisión de Facu fuera de este
  proceso, con su propio ADR.
- El CI sigue corriendo en `main` si algo llega ahí, pero no despliega nada.

## Consecuencias

- Positivas: la versión actual nunca se rompe por la V2; `staging` sirve de vidriera y de prueba.
- Negativas: los jugadores no ven la V2 hasta que Facu decida el reemplazo; la HU-14 termina en `staging`.
