# 0007 — Colyseus para el servidor de juego

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Cada juego necesita salas, reconexión, matchmaking y sincronizar el estado de
la partida a todos los jugadores, con el servidor como autoridad. Varios
juegos esconden información a ciertos jugadores (roles secretos, cartas).

## Decisión

Colyseus (versión estable vigente, 0.17 al momento de escribir) en
`apps/realtime`. Cada juego es un `Room`; el estado se define con
`@colyseus/schema` y la información privada se filtra con `StateView`.
Las reglas viven en `packages/engines/<juego>`, no dentro del `Room`.

## Alternativas consideradas

- **Socket.IO** — da la conexión y las salas básicas; la sincronización de
  estado, el matchmaking y la reconexión con estado habría que escribirlos.
- **Nakama** — plataforma completa en Go (chat, rankings, matchmaking): más de lo necesario.
- **PartyKit / Durable Objects** — atan el servidor a Cloudflare.

## Consecuencias

- Positivas: salas, reconexión y sincronización por diferencias resueltas y probadas.
- Negativas: el estado se modela con el sistema de schema de Colyseus (hay que
  mapear el estado del motor puro a ese schema); dependencia fuerte del framework.
- Escalar a varias instancias requiere el driver y presence de Redis.
