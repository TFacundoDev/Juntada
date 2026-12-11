---
name: api-nest
description: Cómo construir apps/api con NestJS 12 y NodeAdapter — Clean Architecture por módulo (domain, application, adapters, infrastructure), DTOs de protocol validados con Zod, Drizzle, guards, errores y config. Usar SIEMPRE que se toque apps/api, una ruta HTTP o la base de datos.
---

# Api con NestJS

Esta skill define **la arquitectura** (manda sobre las skills `nestjs-*`).
Para la API concreta de Nest (decoradores, módulos oficiales, trampas
conocidas) cargar también `nestjs` y la `nestjs-*` del tema. Si chocan, ver
`.claude/skills/EXTERNAS.md`.

## Módulo por dominio, Clean Architecture (ADR 0013)

```
apps/api/src/
├── modules/
│   └── users/
│       ├── domain/                          1. Entities
│       │   ├── user.entity.ts               entidad + reglas propias
│       │   ├── email.value-object.ts        valores con validación propia
│       │   └── user.errors.ts               errores tipados
│       ├── application/                     2. Use cases
│       │   ├── register-user/
│       │   │   ├── register-user.use-case.ts
│       │   │   ├── register-user.input.ts   puerto de entrada: interface + request model
│       │   │   └── register-user.output.ts  puerto de salida: response model + interface del presenter
│       │   └── ports/
│       │       └── user.gateway.ts          interface de lo que necesita de afuera
│       ├── adapters/                        3. Interface adapters
│       │   ├── http/users.controller.ts     DTO HTTP → request model → caso de uso
│       │   ├── presenters/user.presenter.ts response model → DTO HTTP
│       │   └── gateways/drizzle-user.gateway.ts  implementa user.gateway con Drizzle
│       ├── infrastructure/                  4. Frameworks & drivers
│       │   └── users.module.ts              armado con Nest (providers por factory)
│       └── __tests__/
├── db/            cliente y schema de Drizzle + migraciones
├── config/        variables de entorno validadas con Zod al arrancar
└── common/        filtros de error, guards, pipes compartidos
```

### Regla de dependencias

| Capa | Puede importar de |
| --- | --- |
| `domain` | nada (ni Nest, ni Drizzle, ni otros módulos) |
| `application` | `domain` del mismo módulo |
| `adapters` | `application`, `domain`, `@juntada/protocol`, Nest (solo decoradores HTTP), Drizzle |
| `infrastructure` | todo lo del módulo |

- Los casos de uso **no** llevan `@Injectable()`: son clases puras. Se
  registran en `users.module.ts` con `useFactory`, que es donde Nest les
  inyecta los gateways concretos. Así `application/` no depende de Nest.
- Cada capa tiene sus propios modelos: DTO HTTP (protocol) → request model →
  entidad → response model → DTO de respuesta. Los mapeos viven en el
  controller y en el presenter, no en el caso de uso.
- El caso de uso devuelve su response model; el presenter lo convierte a lo
  que el canal necesita (HTTP hoy, otro mañana).
- Un módulo no importa nada interno de otro: usa los casos de uso que ese
  módulo exporta por su `index.ts`.

## Contextos y eventos (ADR 0014)

La api es un monolito modular: `modules/` contiene **contextos** (`cuentas`,
`estadisticas`, `social`), cada uno con la estructura de arriba.

- Cada contexto es dueño de sus tablas (prefijo o schema propio en Drizzle).
  Prohibido hacer queries o joins sobre tablas de otro contexto.
- Pedir algo a otro contexto: importar solo un caso de uso exportado por su `index.ts`.
- Reaccionar a algo que pasó: escuchar un evento de dominio.
  - Los eventos se definen en `@juntada/protocol` (`eventos/`), en pasado
    (`PartidaTerminada`), con los datos necesarios y versión (`v: 1`).
  - Se publican desde el caso de uso a través de un puerto `EventPublisher`
    (así `application/` no depende de Nest); el adaptador usa `@nestjs/event-emitter`.
  - Los listeners viven en `adapters/events/` del contexto que escucha y
    llaman a un caso de uso propio.
  - Un listener debe ser **idempotente**: procesar dos veces el mismo evento
    no duplica datos (usar el id del evento).
- Realtime entra por `POST /internal/partidas`, protegido con un token
  interno, nunca expuesto al navegador.

## Validación y contratos

- DTOs y esquemas Zod se definen en `@juntada/protocol`, no en la api.
- Validación con Zod nativa de Nest (`@Body({ schema })`, ver `nestjs-feature`) en el controller.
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

- Integración con `@nestjs/drizzle`; el cliente solo se inyecta en `adapters/gateways/`.
- Reglas de `nestjs-data`: owner en el `where` de updates y deletes, unique violation → 409, paginación por cursor, `timestamptz`, transacciones cortas (nunca un `await` de red adentro).

- Cambios de schema solo con migración generada y revisada (`drizzle-kit`).
- Transacciones cuando una operación toca más de una tabla.
- Nunca construir SQL concatenando strings.

## Tests

- Entidades y casos de uso con gateways falsos en memoria (sin Nest ni base).
- Gateways de Drizzle contra Postgres real en Docker (testcontainers o compose).
- Presenters con unit tests de mapeo.
- Algunas rutas end-to-end creando la app con el mismo `NodeAdapter` (ver `nestjs-testing`).
