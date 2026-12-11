---
name: testing
description: Estrategia de tests de Juntada — qué se testea en cada capa, Vitest, fast-check, @colyseus/testing, Testing Library, Playwright, y cómo verificar antes de cerrar una tarea. Usar SIEMPRE que se escriban o arreglen tests, o antes de dar una tarea por terminada.
---

# Testing

## Tipos (ADR 0022)

- **Unitario:** una pieza sola, sin red ni base. La mayoría.
- **Integración:** piezas reales juntas (Postgres, Supertest, `@colyseus/testing`).
- **E2E:** la app entera con Playwright. Pocos; uno por juego como mínimo.

Cobertura mínima: engines 90 %, protocol y application 80 %, UI sin mínimo.

## Qué va en cada capa

| Capa | Herramienta | Qué se prueba |
| --- | --- | --- |
| `engines` | Vitest + fast-check | Cada regla, cada error, propiedades, partida completa. La mayoría de los tests viven acá. |
| `protocol` | Vitest | Esquemas: válidos e inválidos en los límites. |
| `realtime` | `@colyseus/testing` | Una sala con clientes reales: unirse, jugar, reconectar, info privada. |
| `api` | Vitest + Postgres en Docker | Services con fakes; repositories contra base real. |
| `games` / `ui` | Testing Library | Componentes con estado falso. |
| Flujos | Playwright | Pocos: crear sala, unirse, jugar una partida, reconectar. |

## Reglas

- Test primero para comportamiento nuevo: escribirlo, verlo fallar, implementar.
- Un bug arreglado lleva un test que lo reproduce.
- Nada de `.skip`, `.only` ni tests comentados en un commit.
- Tests deterministas: RNG con semilla y tiempo inyectado o falso; nunca `sleep`.
- Testear comportamiento observable, no detalles internos.

## Verificación antes de cerrar

Correr con Turborepo solo lo afectado y mostrar la salida:

```bash
pnpm turbo run lint typecheck test --affected
```

Si se tocó un flujo de usuario, correr también el E2E correspondiente y
probarlo a mano en el navegador.
