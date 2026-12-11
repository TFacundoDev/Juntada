# 0022 — Estrategia de tests

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Las reglas de juego tienen que ser correctas siempre, los PRs los escribe un
agente y Facu los revisa. Hace falta saber qué tipo de test va en cada parte y
cuánto es suficiente. El detalle de uso está en la skill `testing`.

## Decisión

Pirámide de tests: muchos unitarios, menos de integración, pocos E2E.

| Tipo | Qué prueba | Dónde | Herramienta |
| --- | --- | --- | --- |
| **Unitario** | Una pieza sola, sin red ni base | motores, protocol, casos de uso (con fakes), componentes | Vitest, fast-check, Testing Library |
| **Integración** | Varias piezas reales juntas | repositorios contra Postgres real, endpoints de la api, salas con clientes reales | Vitest + Docker, Supertest, `@colyseus/testing` |
| **E2E** | La app entera desde el navegador | crear sala, unirse, jugar, reconectar, login | Playwright |

Mínimos que bloquean el CI:

- `packages/engines`: 90 % de cobertura de líneas y ramas.
- `packages/protocol` y `application` de la api: 80 %.
- UI: sin mínimo; se prueba comportamiento, no cobertura.
- Cada juego migrado: al menos un E2E de partida completa.

Más adelante (no ahora): tests visuales con capturas de Playwright, una vez
que existan los mockups; tests de carga de salas antes de abrir salas públicas.

## Alternativas consideradas

- **Solo E2E** — lentos, frágiles y no dicen dónde está el error.
- **Cobertura alta en todo** — incentiva tests vacíos en la UI.
- **Jest** — más lento y con peor soporte ESM que Vitest.

## Consecuencias

- Positivas: los errores de reglas se atrapan en milisegundos; los E2E cubren lo que ve el usuario.
- Negativas: la integración necesita Docker en local y en CI.
