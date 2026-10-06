---
name: backend-arquitectura
description: Principios de arquitectura, separación de responsabilidades, DRY y seguridad que backend/src debe respetar al construir código nuevo, más los gaps de deuda técnica auditados (pendientes: duplicación de auto-kick room/group, snapshots sin backfill, mensajes de error que se repiten; y los ya resueltos que no hay que reabrir: catálogo de errores, fases de sala, constantes, env, resetProgress, try/catch). Usar SIEMPRE que se toque un archivo de backend/src/ (nuevo o existente) — tanto para construir algo nuevo como para corregir algo ya escrito de paso, incluso si el pedido no menciona "arquitectura" o "buenas prácticas" explícitamente.
---

# Arquitectura y deuda técnica del backend — Juntada

Esta skill tiene dos partes: **cómo construir código nuevo** en `backend/src` (principios,
no una lista de bugs) y **los gaps concretos ya auditados** en el código existente (cuáles
siguen pendientes y cuáles ya se resolvieron; corrección gradual atada a lo que se toca —
mismo criterio que `frontend-deuda-tecnica`).

No es una migración de arquitectura de una sola vez. Es la referencia que aplicás cada vez
que tocás `backend/src`, para que el sistema converja de a poco hacia un mismo estilo en vez
de acumular una forma distinta de resolver lo mismo en cada módulo nuevo.

## Parte 1 — Principios para construir código nuevo

### 1.1 Capas + patrón adaptador: solo en los bordes con infraestructura real

`backend/src/auth/` ya implementa el patrón de referencia de este repo: `http/` (rutas) →
`service/` (lógica de negocio, depende solo de interfaces) → `repository/`/`mail/`
(adaptadores concretos: Drizzle, Resend) → `ports.ts` (las interfaces que separan una capa de
otra) → `index.ts` (composition root que inyecta los adaptadores reales). Ver
`auth/ports.ts`/`auth/index.ts` como ejemplo vivo.

**Aplicá este mismo patrón cuando un módulo nuevo hable con infraestructura externa
intercambiable** (una base de datos, un servicio de terceros, un storage) donde tenga sentido
testear contra un fake sin tocar la infra real.

**No lo apliques** a módulos que solo manejan estado en memoria del proceso, como `rooms/` y
`ws/` hoy (`Map`s en `state/roomStore.ts`). Ahí no hay infraestructura externa que
intercambiar — meter una interfaz `RoomRepository` con un único adaptador "en memoria" es
indirección sin beneficio, exactamente lo que ya prohíbe `.claude/skills/CLAUDE.md`
("no crear abstracciones especulativas"). El patrón que SÍ corresponde ahí ya está aplicado:
`games/engineTypes.ts` (interfaz `GameEngine`) + `games/registry.ts` (selecciona la
implementación concreta por `gameType`) es un adaptador/strategy real — cada `engine.ts` es
una implementación intercambiable del mismo puerto. Un juego nuevo se suma implementando esa
interfaz, no inventando su propia forma de conectar con `roomService`.

Este es el patrón estándar de la industria para juegos de salas en tiempo real (Jackbox,
Codenames, Among Us y similares): estado autoritativo en memoria del proceso servidor, capas
livianas solo en los bordes reales (auth, persistencia, mail, pagos). No hace falta DDD pesado
dentro del loop de juego — sí en los bordes con infraestructura swappeable.

**Techo conocido de esta arquitectura** (no acción hoy, sí algo a tener en cuenta si el
proyecto escala a más de una instancia del servidor): el estado de una sala vive en la RAM de
UN proceso. Correr más de una instancia del backend detrás de un balanceador rompe esto salvo
que se agregue afinidad de sesión (el balanceador siempre manda el código de una sala a la
misma instancia) o se externalice el estado de sala a algo compartido entre instancias (Redis,
que ya se usa para los snapshots de `state/persistence.ts`, escalaría bien vía pub/sub). Si
alguna vez se plantea correr más de una instancia, es right momento de resolver esto — no
antes.

### 1.2 Separación infra/negocio

Ya documentado en `.claude/skills/CLAUDE.md`: `http/`, `ws/`, `state/` son infraestructura;
`games/<id>/`, `rooms/`, `auth/service/` son negocio. Reforzando con ejemplos concretos de
este repo:

- Un handler de `ws/roomHandlers.ts` o `ws/groupHandlers.ts` nunca decide una regla de juego
  (quién puede votar, cuándo termina una ronda) — delega siempre al `engine` correspondiente
  (`getEngine(room.gameType)`). Si estás por escribir un `if` que depende del tipo de juego
  dentro de un handler de `ws/`, esa lógica va al engine, no ahí.
- `rooms/roomService.ts` conoce las reglas genéricas de sala (cupos, host, kick, reconexión) —
  nunca reglas específicas de un juego puntual.
- `auth/http/authRoutes.ts` solo traduce HTTP ↔ `authService` (status codes, parseo de
  request/response) — la lógica de negocio (¿el username está tomado?, ¿la contraseña es
  válida?) vive en `auth/service/authService.ts`.

### 1.3 DRY aplicado a patrones específicos de este backend

Más allá de la regla general de `.claude/skills/CLAUDE.md`, en este backend duplicar suele
aparecer en tres formas puntuales — evitalas desde el código nuevo:

- **Mensajes de error como literales repetidos**: antes de escribir `return { error: "..." }`
  o `sendError(ws, code, "...")` con un texto nuevo, buscá (grep) si ya existe un mensaje
  parecido en el repo. No agregues una tercera redacción de la misma idea.
- **Timers/constantes de tiempo duplicadas**: si dos módulos necesitan el mismo valor de
  timeout/expiración (ej. algo relacionado a cookies y a los tokens que esas cookies
  protegen), que sea una sola constante importada por ambos, no dos cálculos independientes
  que puedan desincronizarse en silencio.
- **Magic strings de fase de sala** (`"lobby"`, `"round"`, `"result"`, etc.): si agregás una
  comparación nueva contra una fase, evaluá si conviene una constante compartida en vez de un
  literal más — hoy `phase` es `string` suelto en `shared-types`, así que un typo en un
  literal no falla en compilación.

### 1.4 Seguridad — lo que ya está bien resuelto (seguir el mismo patrón, no reinventar)

Este backend ya tiene una postura de seguridad razonable — al agregar código nuevo, seguí
estos mismos patrones en vez de inventar uno propio:

- **Rate limiting de dos niveles**: un piso general en `app.ts` (`httpRateLimiter`, 300
  req/min) más límites específicos por tipo de acción sensible (`auth/http/authRoutes.ts`'s
  `authRateLimiter`, `ws/rateLimiter.ts`'s `RATE_LIMITS` por tipo de mensaje WS). Un endpoint
  HTTP o mensaje WS nuevo que sea sensible (crea recursos, cuesta CPU, es un vector de abuso)
  necesita su propio límite explícito, no solo apoyarse en el piso general.
- **Validación de input con zod en el borde**: los mensajes WS se validan contra schemas de
  `shared-types` en `ws/validation.ts` antes de llegar a cualquier handler — los handlers
  reciben `msg` ya validado, nunca confían en el tipo de TypeScript a secas en runtime. Un
  mensaje WS nuevo sigue este mismo patrón. Los endpoints HTTP de `auth/` validan el body de
  forma equivalente — seguí ese ejemplo para un endpoint HTTP nuevo.
- **Secretos nunca en texto plano**: el refresh token y el token de reset de contraseña se
  persisten como hash (SHA-256), nunca el valor crudo (ver `auth/ports.ts`'s comentario en
  `createRefreshToken`). Cualquier token/secreto nuevo que necesite persistirse sigue el mismo
  criterio — hashealo antes de guardarlo, el valor crudo solo existe en tránsito hacia el
  cliente.
- **Passwords**: hasheadas vía `auth/service/passwordHasher.ts`, nunca comparadas ni logueadas
  en texto plano.
- **CORS explícito**: `app.ts` fija `origin` desde `env.CORS_ORIGIN` en producción (permisivo
  solo en dev, donde front y back corren en puertos distintos) — no agregues un wildcard `*`
  nuevo en ningún handler.
- **Errores sin filtrar detalles internos al cliente**: los `ErrorCode` tipados + mensajes
  humanos curados son lo que cruza la red — nunca un stack trace o un error crudo de
  Drizzle/Redis. Sentry (`sentry.ts`) es donde va el detalle interno, no la respuesta al
  cliente.
- **CSP activa** (`app.ts`, `helmet({ contentSecurityPolicy: {...} })`): `script-src 'self'`,
  `connect-src` con `ws:`/`wss:`, Google Fonts como único origen externo. La única concesión es
  `style-src 'unsafe-inline'`, que necesitan los `style={{...}}` que quedan en el frontend: no la
  saques hasta que el frontend no tenga más estilos inline (ver la skill `frontend-deuda-tecnica`),
  y no agregues orígenes nuevos sin una razón concreta.

### 1.5 Tests

Todo módulo de negocio nuevo (`rooms/`, `games/*/engine.ts`, `auth/service/`,
`auth/repository/`) lleva su test desde el commit que lo crea, no después — mismo criterio que
ya exige `.claude/skills/CLAUDE.md` para cambios de comportamiento en general, reforzado acá
porque la lógica de negocio de este backend es la más barata de testear (sin Express, sin
sockets reales — ver los tests actuales de `rooms/roomService.ts` como referencia).

## Parte 2 — Gaps de deuda técnica auditados (código existente)

Auditoría original de 2026-09-18, estado actualizado al 2026-10-06. Corrección gradual: si tu
cambio ya toca uno de estos archivos, corregilo ahí mismo — no vayas a buscar violaciones en
archivos que no ibas a tocar igual. Los números cambian con el tiempo: medilos con `grep` antes
de citarlos, no los copies de acá.

### Pendientes

#### 2.4 Duplicación puntual roomHandlers.ts / groupHandlers.ts

No son "casi calcados" función por función — operan sobre entidades de dominio distintas (sala
standalone vs. instancia de grupo). La duplicación real y barata de extraer es el esqueleto de
auto-kick: `schedulePlayerKick` (`ws/roomHandlers.ts`) vs `scheduleGroupMemberKick`
(`ws/groupHandlers.ts`) — mismo patrón de `setTimeout` + chequeo de `online` + kick + broadcast.

- Si tocás cualquiera de esas dos funciones, evaluá extraer el esqueleto común a `ws/shared.ts`
  (que ya centraliza timers compartidos como `scheduleOfflineReaction`).
- No fuerces una fusión más amplia de create/join/rejoin entre room y group.

#### 2.6 Snapshots (`state/persistence.ts`) sin backfill genérico de schema

Solo loguea un warning si `SCHEMA_VERSION` no coincide; no hay mecanismo que rellene campos
nuevos agregados a `Room`/`Group` al restaurar un snapshot viejo. El backfill es puntual:
`room.waitingPlayers ??= []`, y `migrateRound()` en los engines que lo necesitan (rayado-libre).

- No construyas un framework de migraciones genérico.
- Si agregás un campo **obligatorio** a `Room`, `Group`, o a algún `Player`/`round` de engine que
  pueda faltar en un snapshot restaurado, sumá el backfill puntual en `persistence.ts` (o en el
  `migrateRound` del engine). Un campo **opcional** que el código ya trata como ausente (ej.
  `round.tiebreak` de Tutifrutti) no necesita backfill.

#### 2.1 (resto) Mensajes de error

Ya existe el catálogo: `ENGINE_ERRORS` (`games/engineTypes.ts`) para los engines y
`ROOM_ERRORS` (`rooms/constants.ts`) para sala/grupo. Quedan literales de un solo uso a propósito
(no hace falta catalogar un mensaje que aparece una sola vez).

- Antes de escribir un mensaje de error nuevo, buscá si ya está en uno de esos dos catálogos.
- Si un literal pasa a repetirse en 2+ lugares, movelo al catálogo que corresponda.
- Los `error` de `auth/http/authRoutes.ts` (`username_taken`, etc.) son códigos para el cliente,
  no mensajes: no van a estos catálogos.

### Resueltos (no reabrir sin motivo)

- **2.2 Tests faltantes**: `ws/messaging.ts`, `ws/rateLimiter.ts`, `rooms/rosterUtils.ts`,
  `state/persistence.ts` y los handlers de `ws/groupHandlers.ts` tienen tests.
  `pnpm --filter @juntada/backend test:coverage` exige un mínimo de cobertura: si un cambio lo
  baja, falta un test.
- **2.3 Fases de sala**: `ROOM_PHASE` (`shared-types`: `LOBBY`, `ROUND`, `RESULT`) para las
  genéricas y un `PHASE` local en cada engine para las propias. Código nuevo: nunca comparar
  `phase` contra un texto suelto.
- **2.5 Constante duplicada**: la cookie de refresh usa `REFRESH_TOKEN_TTL_MS` de
  `auth/service/tokenService.ts`. Mismo criterio para cualquier valor que dos módulos necesiten
  igual: una sola constante importada.
- **2.7 `require`/`import` de `env`**: todo usa `import { env }`. El `require(...) as {...}` sigue
  siendo válido solo donde evita un ciclo de módulos real (ws/rooms).
- **2.8 Hooks opcionales de `GameEngine`**: `resetProgress` solo hace falta si el engine guarda
  progreso **fuera** de `room.round` (puntaje en `config`, historial): "Volver al lobby" ya pone
  `room.round = null`. `torneo-futbol` y `recamara` no lo necesitan por eso.
- **2.9 `try/catch` en lecturas de `userRepository`**: descartado. El `try/catch` de
  `createUser`/`updateProfile` existe para traducir la violación de clave única a
  `username_taken`/`email_taken`; una lectura no tiene nada que traducir, y Express + Sentry ya
  capturan el error. No agregues `catch` que solo relancen lo mismo.

## Flujo de trabajo

1. Identificá qué archivo(s) de `backend/src/` vas a tocar (nuevo o existente).
2. Si es código nuevo: aplicá la Parte 1 (capas solo donde corresponde, separación
   infra/negocio, DRY, seguridad, tests) desde el primer commit.
3. Si es un archivo existente: revisalo contra los gaps pendientes de la Parte 2 y corregí lo
   que encuentres ahí — no busques violaciones en el resto del repo.
4. Si la corrección es grande o ambigua (framework de migraciones, catálogo global de errores,
   enum de fases en todo el repo, aplicar ports/adapters a un módulo que hoy no los tiene),
   explicá el trade-off y preguntá antes de aplicarla.
5. Resumí al final qué se construyó/corrigió y por qué, para que el usuario no tenga que
   releer todo el diff.
