# 0001 — Registrar decisiones con ADR

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Las decisiones del proyecto quedaban repartidas en conversaciones y en
documentos que se desactualizaban (ej. `MEJORAS_PENDIENTES.md` recomendaba
Supabase Auth cuando ya se había decidido otra cosa). Además, buena parte del
código se escribe con agentes, que necesitan saber qué está decidido.

## Decisión

Toda decisión de arquitectura se registra en `docs/adr/` con formato MADR,
antes de implementarse. Los ADR aceptados son inmutables.

## Alternativas consideradas

- **Documentos de diseño sueltos** — se desactualizan y no dejan historial del por qué.
- **Solo specs de cambios (openspec)** — describen _qué_ se cambia, no _por qué_ se eligió así.

## Consecuencias

- Positivas: historial claro, los agentes tienen una fuente de verdad, sirve para defender el código.
- Negativas: un paso extra antes de cada decisión importante.
