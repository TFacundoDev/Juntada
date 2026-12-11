# 0019 — Modos de sala: privada, pública y local

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Los jugadores tienen que poder armar partidas entre amigos, encontrar
partidas con desconocidos y jugar en un solo dispositivo.

## Decisión

| Modo | Cómo funciona |
| --- | --- |
| **Privada** | Sala de Colyseus marcada como privada (no aparece en búsquedas). Se entra con un **código corto** (ej. `K7Q2`) o un link de invitación. El creador es el anfitrión (arranca la partida, puede echar jugadores). Contraseña opcional más adelante. |
| **Pública** | Sala visible en el **buscador de salas**: el matchmaker de Colyseus lista las salas públicas con metadatos (juego, jugadores/máximo, estado, idioma). La lista se actualiza en vivo con el `LobbyRoom` integrado de Colyseus. Opción "jugar rápido": entrar a la primera sala pública con lugar. |
| **Local** | Sin servidor: una sesión local corre el motor en el navegador (ADR 0018). |

- El código de sala lo genera realtime (alfabeto sin caracteres ambiguos como 0/O, 1/I).
- Los metadatos visibles de una sala pública se validan con Zod en `protocol`.
- Pasar una sala de privada a pública (o al revés) lo puede hacer el anfitrión antes de empezar.

## Alternativas consideradas

- **Buscador de salas propio en la api** (salas guardadas en Postgres) — duplica lo que el matchmaker de Colyseus ya sabe y se desincroniza.
- **Solo salas privadas** — limita encontrar partidas con otros jugadores.

## Consecuencias

- Positivas: los tres modos usan las mismas salas y motores.
- Negativas: con varias instancias de realtime, el listado de salas necesita el driver/presence de Redis de Colyseus.
- Moderación de salas públicas (nombres, reportes) queda para más adelante.
