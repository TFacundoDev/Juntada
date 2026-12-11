# 0018 — Sesión de juego: misma UI para online y local

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Juntada tiene que poder jugarse online (cada jugador en su dispositivo) y
también en **un solo celular** pasándolo entre jugadores, sin internet. Si la
UI de cada juego hablara directamente con Colyseus, el modo local obligaría a
duplicar pantallas.

## Decisión

La UI de un juego nunca sabe si la partida es online o local. Habla con una
**sesión de juego** (`GameSession`), definida en `packages/game-kit`:

```ts
interface GameSession<Vista, Accion> {
  vista: Vista;                     // lo que este jugador puede ver
  jugadores: JugadorInfo[];
  enviar(accion: Accion): void;
  suscribir(cb: () => void): () => void;
}
```

Hay dos implementaciones (patrón Adapter + Strategy):

- **Online:** adaptador sobre el cliente de Colyseus (vive en `apps/web`).
- **Local:** `crearSesionLocal(motor)` en `game-kit`, que corre el motor puro
  del juego dentro del navegador. El motor se recibe por parámetro (inyección),
  así `game-kit` no importa ningún juego.

Para eso, todo motor cumple una interfaz común `Motor` (solo tipos, en
`packages/protocol`): estado inicial, `aplicar` y `vistaPara`.

En modo local con información oculta (roles, cartas), `game-kit` provee una
pantalla de **"pasá el celular a …"** que tapa la vista entre turnos.

## Alternativas consideradas

- **Pantallas separadas para local y online** — duplica toda la UI de cada juego.
- **Servidor local embebido** — complejo y innecesario: el motor ya es puro y corre en el navegador.

## Consecuencias

- Positivas: el modo local sale casi gratis para cada juego; la UI se testea con una sesión falsa.
- Negativas: la interfaz `GameSession` tiene que cubrir lo que necesitan ambos modos (reconexión solo aplica a online).
- Juegos que dependen de tiempo real entre dispositivos (ej. carreras) pueden no tener modo local.
