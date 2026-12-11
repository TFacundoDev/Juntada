# 0013 — Clean Architecture en la api

- **Estado:** Aceptado — Reemplaza a 0012
- **Fecha:** 2026-12-11

## Contexto

El ADR 0012 eligió hexagonal por ser suficiente para el tamaño actual. Se
reconsidera por dos motivos: la api va a crecer con funcionalidades que no son
juegos (estadísticas, social, rankings), y aprender Clean Architecture
aplicándola en un proyecto real es un objetivo explícito de crecimiento
profesional.

## Decisión

`apps/api` sigue **Clean Architecture** completa, con sus cuatro capas por módulo:

1. **Entities** (`domain/`): entidades, value objects y errores del negocio. TypeScript puro.
2. **Use cases** (`application/`): un caso de uso por acción, con su puerto de
   entrada (input), su puerto de salida (output) y las interfaces de lo que
   necesita de afuera (gateways).
3. **Interface adapters** (`adapters/`): controllers, presenters y gateways
   (repositorios Drizzle, clientes HTTP) que traducen entre el mundo exterior y los casos de uso.
4. **Frameworks & drivers** (`infrastructure/`): Nest, Drizzle, Redis y el armado del módulo.

**Regla de dependencias:** cada capa solo conoce a las de adentro. Nest y
Drizzle no aparecen en `domain/` ni en `application/`.

En `apps/realtime` y en `packages/engines` no cambia nada: el motor es el
dominio puro y la sala es un adaptador de entrada.

## Alternativas consideradas

- **Hexagonal (0012)** — menos archivos y suficiente técnicamente; se descarta
  porque no cumple el objetivo de aprendizaje y Clean da reglas más explícitas
  para una api que va a crecer.
- **Por capas** — acopla el negocio a la base de datos.

## Consecuencias

- Positivas: dominio y casos de uso totalmente independientes de frameworks;
  límites muy explícitos para humanos y agentes; experiencia real con una arquitectura muy usada en la industria.
- Negativas: más archivos y mapeos entre capas (DTO HTTP ↔ input ↔ entidad ↔
  output ↔ respuesta); los módulos simples se sienten ceremoniosos.
- Rendimiento: sin impacto medible.
- Reconsiderar si la ceremonia frena el desarrollo de forma sostenida.
