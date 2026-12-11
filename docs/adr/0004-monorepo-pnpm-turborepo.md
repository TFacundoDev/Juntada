# 0004 — Monorepo con pnpm y Turborepo

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Hay tres aplicaciones (web, api, realtime) que comparten código (protocolo,
motores de juego, UI, configuración). El CI actual es lento.

## Decisión

Un monorepo con **pnpm workspaces** para las dependencias y **Turborepo** para
orquestar tareas (build, test, lint) con caché. Estructura en `apps/*` y
`packages/*` (ver `docs/arquitectura/estructura.md`).

## Alternativas consideradas

- **Nx** — más potente pero más pesado y con más conceptos que aprender.
- **Repos separados** — compartir código exigiría publicar paquetes y versionarlos.
- **pnpm solo** — funciona, pero sin caché de tareas el CI sigue lento.

## Consecuencias

- Positivas: código compartido sin publicar, CI que solo recompila lo que cambió.
- Negativas: hay que respetar las reglas de dependencia entre packages (se
  controlan con lint), y configurar la caché remota.
