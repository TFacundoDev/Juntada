# Cómo trabajamos con Scrum

Tablero: [Juntada V2](https://trello.com/b/8BW2zliO/juntada-v2). Sprints de 4 semanas (unas 9 tareas a una cada 3 días, `docs/trabajo-programado.md`). Sprint 1: 20/12/2026 – 17/01/2027. Prioridades: `docs/migracion.md`.

## Jerarquía

| Nivel | Qué es | Dónde está |
| --- | --- | --- |
| **Épica** (E1…E10) | Objetivo grande que agrupa historias | Lista "Épicas" |
| **Historia** (HU-xx) | Algo con valor para un usuario, entregable en uno o dos sprints | Backlog → Sprint actual → … |
| **Tarea técnica** (T1, T2…) | Un paso técnico de la historia; termina en **un PR** | Checklist de la historia |

- Cada historia lleva su épica en el nombre: `HU-09 · E3 · Migrar Recámara`.
- **El número HU-xx es un identificador, no el orden.** El orden de trabajo es la posición en "Backlog", de arriba hacia abajo.
- Planificar un sprint = pasar las primeras historias del Backlog a "Sprint actual" (la lista no se renombra: la tarea programada la busca por ese nombre). Las fechas del sprint van en la descripción del tablero.
- Capacidad: ~9 tareas técnicas por sprint. Si las revisiones se atrasan, lo que no entró vuelve al tope del Backlog en la revisión del sprint.

| Sprint | Fechas | Historias |
| --- | --- | --- |
| 1 | 20/12/2026 – 17/01/2027 | HU-01, HU-02 (E1) |

| Épica | Contenido |
| --- | --- |
| E1 · Base de la V2 | HU-01, HU-02 |
| E2 · Paridad de plataforma | HU-04, HU-06, HU-03, HU-08 |
| E3 · Migración de juegos en producción | HU-09 a HU-13 |
| E4 · Salida a producción | HU-14 |
| E5 · Juegos en mantenimiento | Se planifica juego por juego |
| E6 · Funcionalidades nuevas | HU-15, HU-05, HU-07 |
| E7 · Juegos "próximamente" | Se planifica juego por juego |
| E8 · Sistema de diseño y game-kit | Se parte en historias al planificar |
| E9 · Decisiones pendientes (ADRs) | Observabilidad, assets, motores gráficos |
| E10 · Juego de carreras | Requiere ADRs previos |

## Historia de usuario

Cada tarjeta es **una historia**. Plantilla:

```
## Historia
Como <rol>, quiero <capacidad>, para <beneficio>.

Estimación: N pts · Prioridad: Must | Should | Could · Áreas: …
Depende de: HU-xx · ADRs: …

## Criterios de aceptación
- Dado <contexto>, cuando <acción>, entonces <resultado observable>.

## Fuera de alcance
Lo que esta historia NO incluye.

## Tareas técnicas (detalle)
T1 · 🎓 <nombre> — <área>
- criterios técnicos, skills a usar, qué aprender
```

- **Checklist "Tareas técnicas"**: un ítem por tarea; cada tarea termina en **un PR**.
- 🎓 marca las tareas que Facu debería estudiar a fondo.
- 🎨 marca las tareas de diseño que hace Facu (mockups); Claude no las toma.
- Cada PR trae una guía de estudio (skill `guia-de-estudio`).
- **Historias técnicas** (sin valor visible para el jugador, como la base del monorepo) se permiten cuando habilitan a las demás, y se aclaran como tales.

## Etiquetas

| Etiqueta | Uso |
| --- | --- |
| Épica | Tarjetas de la lista Épicas |
| Frontend · Backend (api) · Realtime · Motor/Protocol · Infra | Áreas que toca la historia |
| Para aprender | Tiene tareas 🎓 |
| Necesita a Facu | Requiere cuentas, secretos o una decisión; Claude no la toma |
| Bloqueada | Claude no pudo seguir; ver comentario |

## Estimación y prioridad

- **Story points** (Fibonacci: 1, 2, 3, 5, 8, 13): esfuerzo relativo, no horas. Una historia de más de 13 se parte.
- **Prioridad MoSCoW**: Must (sin esto no hay producto), Should (importante), Could (deseable).

## Definición de listo (para entrar a un sprint)

- Historia con criterios de aceptación verificables.
- Tareas técnicas definidas, cada una entregable en un PR.
- Dependencias resueltas o en el mismo sprint antes que ella.
- ADRs necesarios aceptados (o la tarea incluye escribirlos).

## Definición de hecho (para cerrar una tarea o historia)

- Cumple todos sus criterios (de la tarea y, al cerrar la última, de la historia).
- Lint, typecheck, tests y build en verde en CI.
- Tests nuevos para el comportamiento nuevo.
- Revisado por el subagente `revisor` y por Facu (PR mergeado).
- Documentación actualizada si cambió algo de estructura o uso.

## Ceremonias (versión de una persona)

- **Planificación** (inicio del sprint): elegir historias del Backlog → "Sprint actual".
- **Revisión** (fin del sprint): probar lo terminado.
- **Retro corta**: qué ajustar del proceso o de las skills.
