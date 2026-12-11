# Trabajo programado (Claude sin supervisión)

Una tarea programada corre **cada 3 días** (a partir del **20 de diciembre de
2026**) y avanza **una tarea técnica** del tablero de Trello
[Juntada V2](https://trello.com/b/8BW2zliO/juntada-v2). Los 3 días son para que
Facu revise el PR y estudie con calma. Este documento se suma a `CLAUDE.md`;
el formato de historias está en `docs/scrum.md` y las prioridades en `docs/migracion.md`.

## Regla principal: sin aprobación no se avanza

Claude **nunca empieza una tarea nueva si el PR anterior no fue mergeado por
Facu**. Si el PR tiene comentarios o cambios pedidos, la corrida se dedica a
resolverlos en la misma rama. Si Facu cerró el PR sin mergear, la historia se
marca "Bloqueada" y se espera su indicación.

## Procedimiento de cada corrida

0. **Fecha:** si hoy es anterior al 2026-12-20, terminar sin hacer nada.
1. **Revisar el PR anterior** (si no hay ninguno, como en la primera corrida, pasar al paso 2):
   - **Mergeado:** tildar su tarea en el checklist. Si era la última de la
     historia, mover la historia a "Hecho" y marcarla completa.
   - **Abierto con comentarios o cambios pedidos sin resolver:** resolverlos en
     la misma rama, responder cada comentario explicando qué se hizo,
     actualizar la guía de estudio si cambió algo, pushear y terminar.
   - **Abierto sin comentarios nuevos:** terminar avisando que espera revisión.
   - **Cerrado sin merge:** etiquetar "Bloqueada", comentar y terminar.
2. **Elegir la tarea:** la primera historia de "En progreso" o, si no hay, de
   "Sprint actual", sin "Necesita a Facu" ni "Bloqueada"; de su checklist, el
   primer ítem sin tildar. Reglas especiales:
   - **Tarea 🎨 (mockups de Facu):** Claude nunca la hace. Si no está tildada,
     avisarle a Facu que hace falta (una vez por historia, con un comentario en
     la tarjeta) y pasar a la primera tarea sin 🎨 ni pantallas de la siguiente
     historia de juego del sprint (motor, protocol o sala).
   - **Tarea de pantallas de un juego:** solo si su tarea 🎨 está tildada y
     hay mockups en `docs/disenos/<juego>/`. Las pantallas siguen los mockups.
   - Si no queda ninguna tarea posible, terminar avisando qué falta (mockups o planificar el próximo sprint).
3. Mover la historia a "En progreso".
4. **Rama:** `tarea/<hu>-<t>-<slug>` desde el último `origin/refactor/base-v2`.
5. **Implementar** según `CLAUDE.md` (flujo, ruteo de skills, Context7) y el
   detalle de la tarea. Sin Facu presente, Superpowers se usa sin pausas de
   aprobación: el plan se guarda y se ejecuta.
6. **Verificar** con la definición de hecho de `docs/scrum.md`; subagente `revisor` sobre el diff.
7. **Guía de estudio** con la skill `guia-de-estudio`: archivo en
   `docs/aprendizaje/` con diagramas Mermaid y, si la herramienta de artifacts
   está disponible, un artifact con el mismo contenido.
8. **Commits** según `CLAUDE.md` §7.
9. **Push y PR hacia `refactor/base-v2`** con el template más: historia y
   tarea, criterios que cubre, decisiones tomadas, dependencias nuevas, cómo
   probarlo y el link a la guía de estudio (y al artifact, si existe).
10. Comentar en la historia el link del PR (y de la guía) y moverla a "En revisión (PR abierto)".

**Nunca** mergear, pushear a `refactor/base-v2`, `staging` ni `main` (ADR 0028), ni hacer más de una tarea por corrida.

## Decisiones sin Facu presente

- Ante una duda, elegir la opción más profesional y estándar, y anotarla en "Decisiones tomadas".
- Si la duda es de arquitectura, escribir el ADR en el mismo PR; mergear el PR significa que Facu lo aprueba.
- Un ADR en estado `Propuesto` no se implementa: se etiqueta la historia "Necesita a Facu".
- Nunca decidir aspectos visuales de un juego: eso sale de los mockups de Facu.
- Dependencias: las que nombran la tarea o los ADRs están permitidas; cualquier otra, justificada en el PR.

## Cuándo frenar

Si algo impide terminar (error sin resolver en 2 intentos, falta una cuenta o
un secreto, la tarea contradice un ADR): pushear lo hecho, abrir el PR como
**borrador** explicando dónde quedó, etiquetar la historia "Bloqueada" con un
comentario, y no pasar a otra tarea.
