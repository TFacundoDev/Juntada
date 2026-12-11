# 0014 — Monolito modular con contextos y eventos de dominio

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

La api va a sumar funcionalidades que no son juegos (estadísticas, social,
rankings, logros). Si los módulos se llaman entre sí y comparten tablas, cada
funcionalidad nueva obliga a tocar las existentes. No se quieren microservicios:
multiplican el despliegue, la red y la consistencia de datos.

## Decisión

`apps/api` es un **monolito modular**: un solo proceso dividido en
**contextos** (bounded contexts de DDD), cada uno con Clean Architecture por dentro (ADR 0013).

- Contextos iniciales: `cuentas`, `estadisticas`, `social`. Se agregan otros con su ADR.
- Cada contexto es dueño de sus tablas. **Ningún contexto lee ni escribe tablas de otro.**
- Para pedir algo a otro contexto se usa un caso de uso que ese contexto exporta.
- Para reaccionar a algo que pasó se usan **eventos de dominio**
  (`PartidaTerminada`, `UsuarioRegistrado`), definidos en `@juntada/protocol`.
  El que publica no sabe quién escucha.
- Realtime informa a la api por HTTP interno (`POST /internal/partidas`); la
  api valida y publica `PartidaTerminada`.
- Implementación inicial: bus de eventos en memoria (`@nestjs/event-emitter`).

## Alternativas consideradas

- **Microservicios** — descartado: demasiada complejidad operativa para un solo desarrollador.
- **Módulos que se llaman directamente entre sí** — más simple, pero cada
  funcionalidad nueva acopla más módulos.
- **Cola de mensajes desde el inicio** (BullMQ) — garantías que todavía no hacen falta.

## Consecuencias

- Positivas: agregar estadísticas, logros o rankings es escuchar un evento, sin
  tocar los juegos ni otros contextos; un contexto se podría extraer a otro servicio sin reescribirlo.
- Negativas: con el bus en memoria, si el proceso se cae entre guardar y
  publicar, el evento se pierde. Las estadísticas son eventualmente
  consistentes (se actualizan un instante después de la partida).
- **Próximo paso cuando se necesite garantía de entrega:** patrón Outbox (el
  evento se guarda en una tabla en la misma transacción y un proceso lo publica
  en BullMQ). Requiere su propio ADR.
