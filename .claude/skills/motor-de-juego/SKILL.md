---
name: motor-de-juego
description: Cómo escribir las reglas de un juego en packages/engines/<juego> — reducer puro, máquina de estados, Result, RNG inyectado y tests. Usar SIEMPRE que se cree o modifique un motor de juego o se agregue lógica de reglas, aunque el pedido no diga "motor".
---

# Motor de juego

Las reglas de cada juego viven en `packages/engines/<juego>/` y son **puras**:
sin React, sin Colyseus, sin `Date.now()`, sin `Math.random()`, sin timers, sin I/O.

## Forma obligatoria

```ts
// state.ts
export type Fase = "esperando" | "jugando" | "terminado";
export interface Estado { fase: Fase; turno: JugadorId; /* ... */ }

// actions.ts — unión discriminada
export type Accion =
  | { type: "iniciar" }
  | { type: "colocar"; jugador: JugadorId; celda: number };

// reducer.ts
export type Resultado =
  | { ok: true; estado: Estado; eventos: Evento[] }
  | { ok: false; error: CodigoError };

export function aplicar(estado: Estado, accion: Accion, ctx: Contexto): Resultado
```

- `Contexto` trae lo no determinista: `ahora: number` y `rng: () => number` (con semilla).
- Errores de regla (`"no-es-tu-turno"`, `"celda-ocupada"`) se devuelven como
  códigos tipados, nunca se lanzan excepciones ni se devuelven strings libres.
- `eventos` describe lo que pasó (`"ronda-ganada"`) para que la UI anime y la sala avise; el motor no envía nada.
- El estado es inmutable: devolver un objeto nuevo, nunca mutar el recibido.

## Fases

Cada acción declara en qué fases es válida. Una acción fuera de fase devuelve
`{ ok: false, error: "fase-invalida" }`. Las transiciones de fase se hacen solo
dentro del reducer. Si hay más de ~4 fases con condiciones, modelarlas como
tabla de transiciones explícita.

## Información oculta

Exportar `vistaPara(estado, jugador)`: lo que ese jugador puede ver. La sala y
la UI usan esa función; ningún otro lugar decide qué es secreto.

## Tests (obligatorios)

- `src/__tests__/` con Vitest, test primero.
- Un test por regla y por cada error posible.
- Una partida completa de punta a punta.
- Con **fast-check**, propiedades que siempre valen (ej. "el puntaje total
  nunca baja", "nunca hay dos jugadores en el mismo turno"), con RNG con semilla.

## Checklist antes de terminar

- [ ] Ningún import fuera de `@juntada/protocol` (tipos).
- [ ] Ninguna fuente de aleatoriedad o tiempo que no venga de `ctx`.
- [ ] Todas las acciones tienen test de éxito y de error.
- [ ] `vistaPara` cubre todos los datos secretos.
