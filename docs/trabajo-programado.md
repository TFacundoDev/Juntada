# Trabajo programado (Claude sin supervisión)

Una tarea programada corre **cada 2 días** y avanza **una tarea técnica** del
tablero de Trello [Juntada V2](https://trello.com/b/8BW2zliO/juntada-v2).
Facu revisa y mergea los PRs entre corridas. Este documento se suma a
`CLAUDE.md`; el formato de historias está en `docs/scrum.md`.

## Regla principal: sin merge no se avanza

Claude **nunca empieza una tarea nueva si el PR de la anterior no fue mergeado
por Facu**. Si el PR tiene comentarios o cambios pedidos, la corrida se dedica
a resolverlos en la misma rama. Si Facu cerró el PR sin mergear, la tarea se
marca "Bloqueada" y se espera su indicación.

## Procedimiento de cada corrida

1. **Revisar el PR anterior** (el de la historia en "En revisión" o "En progreso"):
   - **Mergeado:** tildar su tarea en el checklist. Si era la última de la
     historia, mover la historia a "Hecho" y marcarla completa; si no, volverla a "En progreso".
   - **Abierto con comentarios o cambios pedidos sin resolver:** resolverlos en
     la misma rama, responder cada comentario en el PR explicando qué se hizo,
     pushear y terminar la corrida.
   - **Abierto sin comentarios nuevos:** no hacer nada más. Terminar avisando que está esperando revisión.
   - **Cerrado sin merge:** etiquetar la historia "Bloqueada", comentar y terminar.
2. **Elegir la tarea:** la primera historia de "En progreso" o, si no hay, de
   "Sprint actual", que no tenga "Necesita a Facu" ni "Bloqueada". De su
   checklist "Tareas técnicas", el **primer ítem sin tildar**. Si no queda
   ninguna, terminar avisando que hay que planificar el próximo sprint.
3. Mover la historia a "En progreso".
4. **Rama:** `tarea/<hu>-<t>-<slug>` (ej. `tarea/hu-01-t2-monorepo-base`) desde el último `origin/refactor/base-v2`.
5. **Implementar** según `CLAUDE.md` (flujo, ruteo de skills, Context7) y el
   detalle de la tarea en la descripción de la historia. Sin Facu presente,
   Superpowers se usa sin pausas de aprobación: el plan se guarda y se ejecuta.
6. **Verificar** con la definición de hecho de `docs/scrum.md`; subagente `revisor` sobre el diff y corregir lo que marque.
7. **Commits** según `CLAUDE.md` §7.
8. **Push de la rama y PR hacia `refactor/base-v2`.** Título: `tipo(scope): …`;
   cuerpo con el template más:
   - **Historia y tarea:** `HU-xx · Tn` con link a la tarjeta.
   - **Qué criterios cubre** y cuáles quedan para otras tareas.
   - **Decisiones tomadas:** cada duda y qué se eligió, con el motivo.
   - **Dependencias nuevas** y por qué.
   - **Cómo probarlo** en local.
   - **Para aprender** (si la tarea tiene 🎓): conceptos explicados en simple,
     archivos para leer en orden y 2-3 preguntas de autoevaluación.
9. Comentar en la historia el link del PR y moverla a "En revisión (PR abierto)".

**Nunca** mergear, pushear a `refactor/base-v2` ni a `main`, ni hacer más de una tarea por corrida.

## Decisiones sin Facu presente

- Ante una duda, elegir la opción más profesional y estándar, y anotarla en "Decisiones tomadas".
- Si la duda es de arquitectura, escribir el ADR en el mismo PR; mergear el PR significa que Facu lo aprueba.
- Un ADR en estado `Propuesto` no se implementa: si la tarea lo necesita, se etiqueta "Necesita a Facu".
- Dependencias: las que nombran la tarea o los ADRs están permitidas; cualquier otra, justificada en el PR.

## Cuándo frenar

Si algo impide terminar (error sin resolver en 2 intentos, falta una cuenta o
un secreto, la tarea contradice un ADR): pushear lo hecho, abrir el PR como
**borrador** explicando dónde quedó, etiquetar la historia "Bloqueada" con un
comentario, y no pasar a otra tarea.
