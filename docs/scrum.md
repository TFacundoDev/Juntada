# Cómo trabajamos con Scrum

Tablero: [Juntada V2](https://trello.com/b/8BW2zliO/juntada-v2). Sprints de 2 semanas. Una tarea cada 3 días (`docs/trabajo-programado.md`). Prioridades: `docs/migracion.md`.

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
