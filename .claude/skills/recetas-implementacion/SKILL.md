---
name: recetas-implementacion
description: Pasos concretos, en orden, para las tareas que más se repiten en Juntada — nuevo caso de uso, nuevo endpoint, nuevo contexto, nuevo evento de dominio y listener, nueva sala de Colyseus, nueva pantalla de juego, nueva migración. Usar SIEMPRE que haya que implementar una de estas piezas, para saber qué archivos tocar y en qué orden.
---

# Recetas de implementación

Cada receta va de adentro hacia afuera (dominio primero, framework al final) y
con test primero. Cargar también la skill de la parte (`api-nest`,
`realtime-colyseus`, `web-next`, `protocolo`).

## Nuevo caso de uso (api)

1. `domain/`: ¿hace falta una entidad, value object o error nuevo? Test + código.
2. `application/<caso>/`: `*.input.ts` y `*.output.ts` (qué entra y qué sale).
3. `application/ports/`: interface de lo que necesita de afuera, si es nueva.
4. Test del caso de uso con un gateway falso en memoria → implementación.
5. `adapters/gateways/`: implementación real del puerto + test contra Postgres.
6. `infrastructure/*.module.ts`: registrar con `useFactory`.

## Nuevo endpoint HTTP

1. `@juntada/protocol`: esquema Zod del request y del response, códigos de error.
2. Caso de uso (receta anterior).
3. `adapters/presenters/`: response model → DTO + test.
4. `adapters/http/*.controller.ts`: validar con el pipe de Zod, llamar al caso
   de uso, pasar por el presenter. Guard si es privado.
5. Test de la ruta con `app.inject()`.

## Nuevo contexto

1. ADR corto: qué responsabilidad tiene y qué tablas le pertenecen.
2. `modules/<contexto>/` con las cuatro capas y su `index.ts` (lo único que otros importan).
3. Tablas propias en Drizzle + migración.
4. Registrar el módulo en `app.module.ts`.

## Nuevo evento de dominio + listener

1. `@juntada/protocol/eventos/`: esquema con `id`, `v`, `ocurrioEn` y datos.
2. Contexto que publica: el caso de uso llama a `EventPublisher` (puerto) al terminar.
3. Contexto que escucha: caso de uso propio que reacciona (test primero, incluido el caso del evento repetido).
4. `adapters/events/`: listener que solo traduce el evento y llama a ese caso de uso.

## Nueva sala de Colyseus

1. Motor listo y testeado (`motor-de-juego`).
2. Mensajes del juego en `protocol`.
3. `<Juego>State.ts` (schema) y `proyectar.ts` (motor → schema) con test.
4. `<Juego>Room.ts`: validar mensaje → `aplicar()` → proyectar → emitir eventos.
5. Registrar la sala en el servidor + test con `@colyseus/testing`.

## Nueva pantalla de juego

1. `hooks/useAcciones.ts`: una función tipada por mensaje del protocolo.
2. `componentes/`: presentacionales con props, test con Testing Library (sin sesión).
3. `fases/<Fase>.tsx` por cada fase del motor: lee `useVista`, compone componentes.
4. `Juego.tsx`: `switch (vista.fase)` → fase. Test con una sesión falsa.
5. `index.ts`: `GameModule` (con `motor` si hay modo local, `Config` si tiene opciones).
6. Registro en web con `next/dynamic`.
7. E2E de una partida (y una en modo local si aplica).

## Nueva migración

1. Cambiar el schema de Drizzle del contexto dueño de la tabla.
2. `drizzle-kit generate`, leer el SQL generado y revisarlo.
3. Si borra o renombra columnas con datos: migración en dos pasos (agregar → migrar datos → quitar).
4. Correrla en local; nunca contra staging o producción sin permiso.
