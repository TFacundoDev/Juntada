---
name: api-nest
description: Cómo construir apps/api con NestJS sobre Fastify — arquitectura hexagonal por módulo (domain, application, infrastructure), DTOs de protocol validados con Zod, Drizzle, guards, errores y config. Usar SIEMPRE que se toque apps/api, una ruta HTTP o la base de datos.
---

# Api con NestJS

## Módulo por dominio, hexagonal (ADR 0012)

```
apps/api/src/
├── modules/
│   └── users/
│       ├── domain/
│       │   ├── user.ts                  entidad + reglas propias
│       │   ├── user.errors.ts           errores tipados del dominio
│       │   └── user.repository.port.ts  interface UserRepository
│       ├── application/
│       │   └── register-user.use-case.ts  depende solo del puerto
│       ├── infrastructure/
│       │   └── drizzle-user.repository.ts implementa el puerto
│       ├── users.controller.ts          entrada HTTP
│       ├── users.module.ts              une puerto ↔ adaptador
│       └── __tests__/
├── db/            schema de Drizzle + migraciones
├── config/        variables de entorno validadas con Zod al arrancar
└── common/        filtros de error, guards, pipes compartidos
```

- **domain**: no importa nada de Nest, Drizzle ni otros módulos. TypeScript puro.
- **application**: un caso de uso por acción del negocio. Recibe puertos por constructor.
- **infrastructure**: único lugar con SQL o clientes externos. Devuelve entidades del dominio, no filas crudas.
- **controller**: sin lógica. Valida la entrada, llama al caso de uso, devuelve un DTO.
- **module**: enlaza el puerto con su adaptador (`{ provide: USER_REPOSITORY, useClass: DrizzleUserRepository }`).
- Un módulo no importa el dominio ni la infraestructura de otro: usa los casos de uso que ese módulo exporta.

## Validación y contratos

- DTOs y esquemas Zod se definen en `@juntada/protocol`, no en la api.
- Un pipe de Zod valida body, params y query de cada ruta.
- Nunca devolver entidades de la base directamente (pueden filtrar campos como hashes).

## Errores

- Un filtro global de excepciones transforma errores a un formato único
  `{ code, message }`. Los `code` vienen de un catálogo en `protocol`.
- Errores esperables se modelan como errores tipados en `domain/`,
  no como `throw new Error("...")` con texto libre.

## Seguridad

- Guards para autenticación y autorización; ninguna ruta privada sin guard.
- Rate limiting con store en Redis.
- Secretos solo por variables de entorno, validadas al iniciar (la app no
  arranca si falta una).
- CORS limitado a los dominios propios.

## Base de datos

- Cambios de schema solo con migración generada y revisada (`drizzle-kit`).
- Transacciones cuando una operación toca más de una tabla.
- Nunca construir SQL concatenando strings.

## Tests

- Dominio y casos de uso con adaptadores falsos en memoria (sin Nest ni base).
- Adaptadores de infraestructura contra Postgres real en Docker (testcontainers o compose).
- Algunas rutas end-to-end con `app.inject()` de Fastify.
