# 0005 — Separar api y realtime (patrón Lichess)

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

El backend tiene dos cargas de trabajo distintas: pedidos HTTP cortos
(cuentas, perfiles, estadísticas) y conexiones WebSocket largas con estado en
memoria (partidas). Lichess resuelve esto con un servicio de WebSockets
(`lila-ws`) separado de su monolito.

## Decisión

Dos procesos separados:

- `apps/api` — HTTP, base de datos, autenticación.
- `apps/realtime` — salas y partidas en vivo.

Se comunican por HTTP interno (realtime valida tokens y reporta resultados a
la api) y comparten tipos desde `packages/protocol`.

## Alternativas consideradas

- **Un solo proceso** — más barato y simple al inicio, pero una partida que
  satura CPU afecta al login y viceversa, y no escalan por separado.
- **Microservicios por juego** — sobreingeniería para esta escala.

## Consecuencias

- Positivas: fallas aisladas, cada parte escala y se despliega por separado.
- Negativas: dos servicios para desplegar y monitorear; la comunicación entre
  ellos tiene que manejar errores y timeouts.
