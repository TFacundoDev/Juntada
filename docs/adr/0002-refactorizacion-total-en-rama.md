# 0002 — Refactorización total en una rama

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

El proyecto actual tiene usuarios reales, pero su estructura y su código no
convencen y no se entienden por completo. Se quiere rehacerlo con la
arquitectura más profesional posible y entendiendo cada pieza, sin crear otro
repositorio.

## Decisión

Se rehace el proyecto en la rama `refactor/base-v2` (creada desde `staging`),
diseñando desde cero. El código viejo se consulta como referencia y se rescata
**solo** si encaja en el diseño nuevo; nunca se adapta el diseño para
conservarlo. Producción (`main`) no se toca hasta que la versión nueva
reemplace a la vieja.

## Alternativas consideradas

- **Repositorio nuevo** — descartado por preferencia: un solo repo, un solo historial.
- **Migración incremental sobre la estructura actual** — ata el diseño nuevo a decisiones viejas.

## Consecuencias

- Positivas: diseño limpio, entendido de punta a punta.
- Negativas: durante la reescritura no hay mejoras en producción; la rama
  diverge mucho de `staging` y el merge final será un reemplazo, no un merge fino.
- Se construye primero un _walking skeleton_ (un juego simple de punta a punta,
  con CI y deploy a staging) antes de migrar juegos.
