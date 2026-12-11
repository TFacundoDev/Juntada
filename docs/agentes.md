# Estándar de trabajo con agentes

## Flujo para cada tarea

Basado en Superpowers (ADR 0011). Cada paso tiene una salida concreta.

| # | Paso | Quién | Salida | Superpowers |
| - | --- | --- | --- | --- |
| 1 | **Entender** | Facu + agente | Pregunta o tarjeta clara de qué se quiere | — |
| 2 | **Diseñar** | agente propone, Facu aprueba | Diseño corto; si hay decisión de arquitectura, un ADR | `brainstorming` |
| 3 | **Planificar** | agente | Lista de pasos chicos, cada uno verificable | `writing-plans` |
| 4 | **Implementar** | Facu escribe, el agente guía (o el agente escribe y Facu revisa) | Código + tests, test primero | `test-driven-development` |
| 5 | **Revisar** | subagente `revisor` | Lista de problemas contra ADRs y skills | `requesting-code-review` |
| 6 | **Verificar** | agente | Lint, typecheck, tests y prueba manual en verde | `verification-before-completion` |
| 7 | **Cerrar** | Facu aprueba | Commit / PR (solo con permiso) | `finishing-a-development-branch` |

Tareas triviales (un typo, un texto) saltean los pasos 2, 3 y 5.

## Modo aprendizaje

El objetivo es entender y poder defender el código. Por defecto:

- El agente explica el concepto antes de escribir código que lo use.
- Las piezas nuevas importantes (primer módulo de Nest, primera sala de
  Colyseus, primer motor) las escribe Facu con guía; el agente revisa.
- Las repeticiones de un patrón ya entendido las puede escribir el agente.

## Límites de los agentes

### Nunca, sin permiso explícito en el chat

- `git push`, abrir o mergear PRs.
- Commitear (salvo los commits de un plan ya aprobado, ver `CLAUDE.md` §7).
- Agregar, quitar o actualizar dependencias.
- Crear o cambiar decisiones de arquitectura sin un ADR aprobado.
- Tocar `main`, variables de entorno reales, secretos o configuración de deploy.
- Borrar archivos fuera de lo que pide la tarea.
- Ejecutar migraciones contra una base que no sea local.

### Alcance

- Una tarea = un objetivo. Lo que se descubra fuera de alcance se anota, no se arregla.
- Si la tarea crece más de lo previsto (más de ~10 archivos, o toca otra
  app/package no planeada), el agente para y consulta.
- Respetar las reglas de dependencia de `docs/arquitectura/estructura.md`.
- No crear abstracciones para casos que todavía no existen.

### Cuándo parar y preguntar

- El mismo error o test falla después de 2 intentos distintos.
- La instrucción contradice un ADR o una skill.
- Hay dos interpretaciones razonables y la elección es costosa de revertir.
- Se necesita información que no está en el repo.

### Evidencia, no afirmaciones

- "Funciona" significa: se corrió el comando y se muestra la salida.
- No se marca nada como terminado con tests en rojo, saltados o comentados.
- No se modifican tests para que pasen sin explicar por qué el test estaba mal.

## Subagentes del proyecto (`.claude/agents/`)

| Agente | Para qué | Puede |
| --- | --- | --- |
| `explorador` | Buscar en el código y en el repo viejo | Solo leer |
| `revisor` | Revisar un cambio contra ADRs, skills y estructura | Solo leer |

Los subagentes se usan solo cuando ahorran contexto (búsquedas amplias,
revisión independiente). Para tareas chicas, el agente principal trabaja solo.

## Trabajo programado

Cada 3 días, desde el 20/12/2026, una tarea programada avanza una tarea técnica de Trello y abre un PR. No avanza hasta que Facu mergea el anterior.
Procedimiento y límites: `docs/trabajo-programado.md`.

## Ahorro de tokens

- No releer archivos ya leídos en la sesión.
- Skills cortas; el detalle va en `docs/`, que se lee solo cuando hace falta.
- Una sesión por tarjeta; no arrastrar contexto de tareas anteriores.
