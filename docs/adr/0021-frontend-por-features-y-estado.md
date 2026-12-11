# 0021 — Frontend organizado por features y manejo de estado

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Next.js decide el ruteo (`app/`), pero no cómo se organiza el resto del código
de `apps/web`. Sin una regla, los componentes, hooks y llamadas a la api
terminan mezclados en carpetas por tipo (`components/`, `hooks/`) y cualquier
cosa importa cualquier cosa. Además hay que decidir dónde vive el estado.

## Decisión

**1. Organización por features** (la misma idea que el monolito modular de la api):

```
apps/web/src/
├── app/                 solo rutas: páginas delgadas que componen features
├── features/
│   ├── cuentas/         login, registro, recuperar contraseña
│   ├── salas/           crear, unirse, buscar públicas
│   ├── perfil/
│   └── <feature>/
│       ├── components/
│       ├── hooks/
│       ├── api.ts       llamadas a la api de esta feature
│       └── index.ts     lo único que se puede importar desde afuera
├── lib/                 cliente http, config, utilidades sin dominio
└── realtime/            adaptador online de GameSession
```

Reglas: una feature no importa el interior de otra (solo su `index.ts`);
`app/` compone features; `lib/` no conoce features. Se controla con lint
(`eslint-plugin-boundaries` o reglas de import de Turborepo, a definir en HU-01).

**2. Estado, según su tipo:**

| Tipo | Ejemplo | Dónde |
| --- | --- | --- |
| Estado de servidor | perfil, estadísticas, salas públicas | **TanStack Query** |
| Estado de la partida | vista, jugadores | `GameSession` (ADR 0018) |
| Estado de la URL | código de sala, filtros | parámetros de ruta / search params |
| Estado de UI | modal abierto, input | `useState` / Context de React |

No se agrega una librería de estado global (Zustand, Redux). Si aparece un
caso que React no cubre bien, se propone en un ADR nuevo.

**3. Cliente de la api tipado** en `lib/`, que valida las respuestas con los
esquemas Zod de `packages/protocol`.

## Alternativas consideradas

- **Carpetas por tipo** (`components/`, `hooks/`, `services/`) — simple al principio, se desordena al crecer.
- **Feature-Sliced Design completo** — más capas y reglas de las que necesitamos.
- **Zustand o Redux desde el inicio** — la mayoría del estado es de servidor o de partida, ya cubiertos.
- **`fetch` a mano con `useEffect`** — hay que reimplementar caché, reintentos y carga.

## Consecuencias

- Positivas: cada feature se entiende y se borra sola; el estado tiene un lugar claro.
- Negativas: TanStack Query es una dependencia más para aprender; hay que mantener los `index.ts`.
