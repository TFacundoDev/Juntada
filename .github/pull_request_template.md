## Historia y tarea

<!-- Ej.: HU-01 · T2 — link a la tarjeta de Trello -->

## Qué cambia y por qué

## Criterios de aceptación que cubre

- [ ] …

## Decisiones tomadas

<!-- Opciones elegidas sin Facu presente y por qué. ADR nuevo si corresponde. -->

## Dependencias nuevas

<!-- Ninguna, o cuál y por qué (con su ADR). -->

## Cómo probarlo

## Guía de estudio

<!-- Link a docs/aprendizaje/… y al artifact, si existe. -->

## Checklist (solo lo que realmente se verificó)

- [ ] `pnpm turbo run lint typecheck test build --affected` en verde (salida en el PR)
- [ ] CI en verde: checks `calidad` y `cobertura`
- [ ] Tests nuevos para el comportamiento nuevo (ADR 0022)
- [ ] Respeta los límites de `docs/arquitectura/estructura.md`
- [ ] Revisado por el subagente `revisor`
- [ ] Docs y ADRs actualizados si aplica
- [ ] No toca `main` ni secretos
