# Trabajo programado (Claude sin supervisión)

Una tarea programada corre **cada 2 días** y avanza **una tarjeta** del
tablero de Trello "Juntada v2 — Scrum". Facu revisa y mergea los PRs entre
corridas. Este documento es el procedimiento completo; se suma a `CLAUDE.md`.

## Procedimiento de cada corrida

1. **Ordenar el tablero.** Las tarjetas de "En revisión (PR abierto)" cuyo PR
   ya fue mergeado pasan a "Hecho" (marcar como completas).
2. **¿Hay un PR anterior sin mergear?** Si queda alguna tarjeta en "En
   revisión" con PR abierto, **no empezar otra**: las tarjetas del sprint son
   secuenciales y Facu necesita tiempo para revisar. Terminar la corrida con
   un resumen corto.
3. **Elegir la tarjeta:** la primera de "Sprint actual" que no tenga las
   etiquetas "Necesita a Facu" ni "Bloqueada". Si no hay ninguna, terminar
   avisando que hay que planificar el próximo sprint.
4. Moverla a "En progreso".
5. **Rama:** `tarea/<id-en-minúscula>-<slug>` (ej. `tarea/s1-2-monorepo-base`)
   desde el último `origin/refactor/base-v2`.
6. **Implementar** siguiendo `CLAUDE.md` (flujo, ruteo de skills, Context7) y
   los criterios de aceptación de la tarjeta. Sin Facu presente, Superpowers
   se usa sin las pausas de aprobación: el plan se guarda y se ejecuta.
7. **Verificar:** lint, typecheck, tests y build en verde. Subagente `revisor`
   sobre el diff, y corregir lo que marque.
8. **Commits** según `CLAUDE.md` §7 (español, autor Facu, sin co-autor).
9. **Push de la rama y PR hacia `refactor/base-v2`** con el template y estas
   secciones extra:
   - **Decisiones tomadas:** cada duda que hubo y qué se eligió, con el motivo.
   - **Dependencias nuevas:** cuáles y por qué.
   - **Cómo probarlo:** comandos para correrlo en local.
   - **Para aprender** (solo si la tarjeta tiene esa etiqueta): conceptos
     nuevos explicados en simple, archivos para leer en orden y 2-3 preguntas
     para autoevaluarse.
10. Comentar en la tarjeta el link del PR y moverla a "En revisión (PR abierto)".

**Nunca** mergear, pushear a `refactor/base-v2` ni a `main`, ni tocar más de una tarjeta por corrida.

## Decisiones sin Facu presente

- Si hay dudas, elegir la opción más profesional y estándar de la industria, y anotarla en "Decisiones tomadas".
- Si la duda es de arquitectura (dependencia importante, servicio externo,
  cambio de estructura), escribir el ADR en el mismo PR. Mergear el PR
  significa que Facu lo aprueba; si no lo aprueba, lo comenta en el PR.
- Dependencias: las que nombran la tarjeta o los ADRs están permitidas. Cualquier otra, justificada en el PR.

## Cuándo frenar

Si algo impide terminar (un error que no se resuelve en 2 intentos, falta una
cuenta o un secreto, la tarjeta contradice un ADR):

- Pushear lo hecho y abrir el PR como **borrador** explicando dónde quedó.
- Etiquetar la tarjeta "Bloqueada", comentar el motivo y dejarla en "En progreso".
- No pasar a otra tarjeta.
