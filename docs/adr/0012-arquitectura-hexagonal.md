# 0012 — Arquitectura hexagonal en api y realtime

- **Estado:** Reemplazado por 0013
- **Fecha:** 2026-12-11

## Contexto

Hay que elegir cómo organizar el código dentro de `apps/api` y `apps/realtime`.
Se busca que las reglas de negocio se puedan testear sin base de datos ni red,
y que la infraestructura (Drizzle, Redis, Colyseus, proveedores externos) se
pueda reemplazar sin tocarlas.

## Decisión

**Arquitectura hexagonal** (puertos y adaptadores):

- `domain/`: entidades, errores e interfaces (puertos). Sin Nest, sin Drizzle.
- `application/`: casos de uso. Dependen solo de los puertos.
- `infrastructure/`: adaptadores que implementan los puertos (repositorios Drizzle, clientes HTTP, Redis).
- Entrada (controllers HTTP, salas de Colyseus): validan, llaman a un caso de uso y responden.

Las dependencias apuntan siempre hacia `domain`. Los motores de juego
(`packages/engines`) cumplen el rol de dominio de las partidas.

## Alternativas consideradas

- **Por capas** (controller → service → repository) — más simple, pero el
  negocio queda acoplado a la base de datos y los tests necesitan mockear Drizzle.
- **Clean Architecture** — misma idea con más capas (entidades, casos de uso,
  adaptadores de interfaz, frameworks); para el tamaño de la api suma archivos
  y ceremonia sin un beneficio claro.

## Consecuencias

- Positivas: dominio testeable sin infraestructura, adaptadores reemplazables, límites claros para agentes.
- Negativas: más archivos e interfaces que en una arquitectura por capas.
- Rendimiento: sin impacto medible; la indirección cuesta nanosegundos frente a milisegundos de red y base de datos.
- Un módulo muy simple (CRUD sin reglas) puede tener casos de uso de una línea; se acepta para mantener la consistencia.
