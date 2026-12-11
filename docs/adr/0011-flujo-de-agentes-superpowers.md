# 0011 — Flujo de agentes con Superpowers

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Buena parte del desarrollo se hace con agentes de IA. Se necesita un flujo
estándar (pensar antes de codear, tests primero, revisión) y límites claros,
sin gastar demasiados tokens.

## Decisión

- **Superpowers** (`obra/superpowers`, marketplace oficial de Claude Code) como
  flujo base: brainstorming → plan → TDD → revisión → cierre de rama.
- Encima, las reglas propias del proyecto: `CLAUDE.md` (límites de agentes,
  commits), skills de `.claude/skills/` (cómo se construye cada parte) y
  agentes de `.claude/agents/`. Las instrucciones del proyecto tienen prioridad
  sobre las skills de Superpowers.

## Alternativas consideradas

- **Gentle AI** — flujo SDD completo con orquestador y memoria, pero consume
  más tokens y se superpone con Superpowers.
- **Flujo 100 % propio** — hay que escribir y mantener todo lo que Superpowers ya resuelve.
- **Usar ambos** — dos flujos compitiendo, más gasto y comportamiento impredecible.

## Consecuencias

- Positivas: flujo probado y mantenido por terceros; las reglas del proyecto quedan versionadas en el repo.
- Negativas: dependencia de un plugin externo; sus actualizaciones pueden cambiar el comportamiento.
- El estándar completo está en `docs/agentes.md`.
