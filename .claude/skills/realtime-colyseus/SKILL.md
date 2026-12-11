---
name: realtime-colyseus
description: Cómo construir salas en apps/realtime con Colyseus — sala delgada que delega en el motor, schema, StateView para info privada, mensajes validados, reconexión y timers por deadline. Usar SIEMPRE que se toque apps/realtime o se conecte un juego al servidor.
---

# Realtime con Colyseus

Antes de usar una API de Colyseus, verificá la versión instalada en
`apps/realtime/package.json` y consultá la documentación de esa versión
(docs.colyseus.io). No escribas APIs de memoria: cambian entre versiones.

## Sala delgada

El `Room` solo hace cuatro cosas:

1. **Recibir** un mensaje y validarlo con el esquema Zod de `@juntada/protocol`.
2. **Traducirlo** a una acción y llamar a `aplicar()` del motor.
3. Si `ok`, **proyectar** el estado del motor al schema de Colyseus; si no, responder el error solo a ese cliente.
4. **Emitir** los `eventos` del motor como mensajes (sonidos, animaciones).

Con la misma regla de dependencias de la api (ADR 0013) el `Room` es un adaptador de entrada y el
motor es el dominio. Lo que la sala necesite de afuera (validar token, guardar
resultados en la api) se usa a través de un puerto (`ResultadosPort`) con su
adaptador HTTP en `infrastructure/`, nunca con `fetch` directo en la sala.

Ninguna regla de juego se escribe en el `Room`. Si aparece un `if` sobre reglas, va al motor.

```
apps/realtime/src/rooms/<juego>/
├── <Juego>Room.ts     ciclo de vida + mensajes
├── <Juego>State.ts    schema de Colyseus
└── proyectar.ts       estado del motor → schema (función pura, testeada)
```

## Estado vs mensajes

- **State** (sincronizado por diferencias): todo lo que un jugador que se
  reconecta necesita ver (tablero, puntajes, fase, deadline).
- **Mensajes**: eventos efímeros que no hace falta recuperar.

## Información privada

Datos secretos (rol, cartas en mano) se marcan para `StateView` y cada cliente
recibe solo lo suyo, según `vistaPara()` del motor. Nunca mandar todo y "ocultarlo en la UI".

## Tiempo

- Los timers se programan con el reloj de la sala (`this.clock`), nunca `setTimeout` suelto.
- Al cliente se le manda `deadline` (timestamp de fin), no "quedan N segundos".
- Al vencer, la sala envía una acción al motor (`{ type: "tiempo-agotado" }`).

## Reconexión y seguridad

- Permitir reconexión con un tiempo límite; el jugador conserva su lugar.
- `onAuth` valida el token contra la api antes de aceptar al cliente.
- Límite de mensajes por cliente (rate limit) para evitar spam.
- Nunca confiar en el `jugadorId` que manda el cliente: usar `client.sessionId` / el usuario autenticado.

## Tests

- `proyectar.ts` con unit tests.
- Integración con `@colyseus/testing`: crear sala, conectar clientes, jugar una ronda.
