# Juntada — instrucciones para agentes

Plataforma web de juegos multijugador. Rama de trabajo: `refactor/base-v2`
(reescritura total, ver `docs/adr/0002`). El código viejo es solo referencia.

## Antes de empezar cualquier tarea

1. Leer `docs/adr/README.md` (decisiones vigentes) y, si la tarea toca
   estructura, `docs/arquitectura/estructura.md`.
2. Seguir el flujo y los límites de `docs/agentes.md`.
3. Cargar la skill de la parte que se toca (`.claude/skills/`), `recetas-implementacion`
   para tareas repetidas y `modo-mentor` cuando se implementa algo por primera vez.
4. Patrones y buenas prácticas: `docs/arquitectura/patrones.md` y `docs/arquitectura/buenas-practicas.md`.

Estas instrucciones tienen prioridad sobre las skills de plugins (Superpowers).

## Stack (no cambiar sin ADR)

TypeScript estricto · pnpm + Turborepo · Next.js (web) · NestJS sobre Fastify
(api) · Colyseus (realtime) · Zod (protocol) · Postgres + Drizzle · Redis ·
Vitest · Playwright.

## Reglas que no se negocian

- Nunca commit, push, PR ni dependencias nuevas sin permiso explícito.
- Las reglas de juego van en `packages/engines/<juego>`, puras y testeadas.
- Todo dato que entra por red se valida con Zod en el borde.
- Un juego nunca importa de otro juego; las apps no se importan entre sí.
- Antes de dar algo por terminado: lint, typecheck y tests en verde, con la salida mostrada.

## Commits y PRs

- Conventional commits en español: `tipo(scope): resumen en minúscula sin punto`.
  Tipos: `feat`, `fix`, `refactor`, `perf`, `test`, `docs`, `style`, `chore`.
- Autor: Facu. **Sin** `Co-Authored-By` ni menciones a Claude.
- El cuerpo explica el _por qué_.
- PRs con el template de `.github/pull_request_template.md`, en español, con
  el checklist reflejando lo que realmente se verificó.
