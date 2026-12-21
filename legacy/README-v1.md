# Juntada

Plataforma de juegos para jugar en grupo. Cada juego se puede jugar en
**modo local** (un solo dispositivo que se pasa por turnos) o en **modo
multijugador online** (cada uno desde su celular, conectados por código de
sala o de grupo).

TypeScript de punta a punta · React + Vite + Tailwind · WebSocket + Express ·
Postgres (cuentas) + Redis opcional (recuperar salas tras un reinicio).

## Tabla de contenidos

- [Juegos disponibles](#juegos-disponibles)
- [Stack](#stack)
- [Estructura del proyecto](#estructura-del-proyecto)
- [Salas y grupos](#salas-y-grupos)
- [Selección de juego](#selección-de-juego)
- [Puesta en marcha](#puesta-en-marcha)
- [Scripts](#scripts)
- [Tests, tipos y lint](#tests-tipos-y-lint)
- [Integración continua](#integración-continua)
- [Producción y deploy](#producción-y-deploy)
- [Cómo se juega cada juego](#cómo-se-juega-cada-juego)
  - [El Impostor](#el-impostor)
  - [Torneo de Fútbol](#torneo-de-fútbol)
  - [Ruleta](#ruleta)
  - [Ta-Te-Ti](#ta-te-ti)
  - [Sintonía](#sintonía)
  - [Limón Limón](#limón-limón)
  - [Tutifrutti](#tutifrutti)
  - [Rayado](#rayado)
  - [Recámara](#recámara)
  - [Color Correcto](#color-correcto)
  - [¿Quién Soy?](#quién-soy)
- [Agregar un juego nuevo](#agregar-un-juego-nuevo)
- [Notas técnicas](#notas-técnicas)

## Juegos disponibles

| Juego            | Estado        | Jugadores |
| ---------------- | ------------- | --------- |
| El Impostor      | Jugable       | 3+        |
| Tutifrutti       | Jugable       | 2+        |
| Rayado           | Jugable       | 2+        |
| Recámara         | Jugable       | 2+        |
| Color Correcto   | Jugable       | 2+        |
| Sintonía         | Mantenimiento | 2+        |
| Ta-Te-Ti         | Mantenimiento | 2         |
| Ruleta           | Mantenimiento | 1+        |
| Torneo de Fútbol | Mantenimiento | 2+        |
| Limón Limón      | Mantenimiento | 2+        |
| ¿Quién Soy?      | Mantenimiento | 2+        |

Todos los jugables se pueden jugar en modo local (un dispositivo) y online.
Los de **mantenimiento** (`maintenance: true`) ya existen pero están
bloqueados mientras se rehacen: aparecen en el menú con su badge y no se
pueden arrancar (ver `apps/web/src/games/maintenance.ts`; en `staging` se
desactiva el bloqueo con `VITE_DISABLE_MAINTENANCE_GATE=true` para poder
probarlos). Los demás juegos del menú son **Próximamente** (`comingSoon:
true`): Ahorcado, Bomba, Cabezones, Clave Secreta, Confesiones Anónimas,
Película en Emojis, Más Probable, Memotest, Mímica, Pelota Rebote, Reacción,
Riel Salvaje, Spam Tap, Termina la Historia, Tiempo Exacto, Trivia, Último
en Tocar, Verdad o Reto y Yo Nunca Nunca — registrados pero no jugables
todavía; ver [Agregar un juego nuevo](#agregar-un-juego-nuevo).

El primer uso pide un nombre de jugador una única vez (se guarda en el
dispositivo) y, desde ahí, se puede crear o unirse tanto a una sala suelta
para un juego puntual como a un grupo persistente donde varios juegos se
abren y cierran sin perder al resto de los integrantes — ver [Salas y
grupos](#salas-y-grupos).

## Stack

- **Backend:** Node.js + TypeScript (`tsx`), Express 5, WebSocket (`ws`),
  validación con `zod`, logging estructurado con Pino. Cuentas de usuario en
  Postgres (Drizzle ORM; contraseñas con `argon2`, sesiones con JWT y
  refresh tokens). El estado de las partidas vive en memoria; un snapshot
  periódico a Redis (opcional, `REDIS_URL`) lo recupera tras un reinicio.
  Errores a Sentry (opcional, `SENTRY_DSN`).
- **Frontend:** React 18 + TypeScript + Vite, React Router 7, sin librería
  de componentes externa. Estilos con **Tailwind v4** (`@theme` en
  `apps/web/src/theme/tailwind.css`); la migración desde estilos inline y
  `.css` sueltos es gradual (ver `docs/MEJORAS_PENDIENTES.md`).
- **Testing:** `node --test` en el backend, Vitest + Testing Library en el
  frontend y en `packages/*`, Playwright para los e2e y para los tests
  visuales de componentes.
- **Monorepo:** pnpm workspaces, con lógica de juego compartida en
  `packages/*` cuando backend y frontend la necesitan por igual.

## Estructura del proyecto

```
juntada/
├── apps/
│   ├── server/                 @juntada/server — Express + WebSocket
│   │   ├── server.ts                entry point
│   │   └── src/
│   │       ├── app.ts                composición de express + http + ws
│   │       ├── env.ts                validación de variables de entorno (zod)
│   │       ├── logger.ts             logging estructurado (pino)
│   │       ├── sentry.ts             captura de errores (no-op sin SENTRY_DSN)
│   │       ├── auth/                 registro, login, refresh tokens, perfil
│   │       ├── db/                   cliente de Postgres, schema y migraciones (Drizzle)
│   │       ├── rooms/                lifecycle genérico de salas y grupos
│   │       │   ├── roomService.ts      crear/unir/kick/reconectar una sala (una partida)
│   │       │   └── groupService.ts     crear/unir/reconectar un grupo (varias salas)
│   │       ├── games/
│   │       │   ├── registry.ts        registro de motores de juego
│   │       │   ├── engineTypes.ts     contrato GameEngine compartido por todos los motores
│   │       │   └── <juego>/           un motor por juego (impostor, tutifruti, rayado-libre,
│   │       │                          recamara, color-correcto, sintonia, tateti, ruleta,
│   │       │                          torneo-futbol, limon-limon, quien-soy)
│   │       ├── ws/                    transporte WS, validación, rate limiting
│   │       ├── state/                 Maps en memoria (rooms, groups, clients, timers) + snapshot a Redis
│   │       └── http/                  rutas HTTP (health, estáticos del frontend)
│   │   └── test/                     tests unitarios (node --test)
│   │
│   └── web/                    @juntada/web — React + Vite
│       ├── visual/             tests visuales de componentes (capturas de referencia)
│       └── src/
│           ├── App.tsx                shell: nombre de jugador → elegir juego → elegir modo
│           ├── games/
│           │   ├── registry.ts        registro de juegos (frontend)
│           │   ├── gameTypes.ts       contrato GameDef compartido por todos los juegos
│           │   ├── maintenance.ts     bloqueo de juegos en mantenimiento
│           │   └── <juego>/           LocalGame, ConfigPanel, RoundView, componentes propios
│           ├── features/multiplayer/  shell de sala/grupo genérico + hook de WS
│           │   ├── MultiplayerGame.tsx     UI de conectar/crear/unirse y el lobby de grupo
│           │   ├── useMultiplayerSocket.ts hook de WebSocket (conexión, reconexión, sesión)
│           │   └── playerName.ts           nombre de jugador persistido en localStorage
│           ├── components/            UI compartida: shell/ (home, header, picker), dialogs/,
│           │                          game-kit/ (piezas de juego), setup/, ui/ (Btn, Toast, Avatar, ...)
│           ├── test/                  setup y mocks para Vitest
│           └── theme/                 Tailwind (tailwind.css), variables --jt-* y estilos compartidos
│
├── tests/
│   └── e2e/                    tests Playwright de punta a punta (necesitan Postgres)
├── docs/                       documentación (WebSocket, mejoras pendientes, planes de juegos)
│
└── packages/
    ├── shared-types/            @juntada/shared-types — contrato de mensajes WS
    │                              (ClientMessage/ServerMessage) y de Room/Group/Player,
    │                              compartido entre backend y frontend
    └── <nombre>/                @juntada/<nombre> — datos y reglas puras de cada juego
                                   (impostor-data, tutifruti-scoring, recamara-engine,
                                   tateti-board, torneo-futbol-bracket, core-utils, ...),
                                   con sus propios tests (`pnpm test:packages`)
```

**Por qué está separado así:** el manejo de salas (crear, unirse, reconectar,
expulsar, límites) es genérico y no sabe nada de ningún juego en particular.
Cada juego implementa un contrato (`GameEngine` en el backend, `GameDef` en
el frontend) y se enchufa registrándose en su `registry.ts`. Agregar un
juego nuevo no debería requerir tocar `roomService.ts`, `handlers.ts`,
`App.tsx` ni `MultiplayerGame.tsx`.

Ver [docs/WEBSOCKET.md](./docs/WEBSOCKET.md) para la referencia completa de mensajes
cliente↔servidor.

## Salas y grupos

Hay dos formas de entrar al modo online:

- **Sala suelta:** se elige un juego puntual desde el menú y se crea o se
  une una sala con ese único juego (`create_room` / `join_room`). Al
  terminar, la sala queda en el lobby lista para otra ronda o para volver
  al menú.
- **Grupo:** un lobby persistente, con su propio código, donde cualquier
  integrante puede abrir una instancia de cualquier juego habilitado
  (`create_instance`) y el resto decide por su cuenta si se suma
  (`join_instance`) o se queda mirando otra cosa. Varias instancias pueden
  estar abiertas al mismo tiempo bajo el mismo grupo, y salir de una
  (`leave_instance`) no saca a nadie del grupo en sí (`leave_group`).

Un jugador desconectado (se le cortó el WiFi, se le apagó la pantalla) queda
marcado como offline pero conserva su lugar durante una ventana de gracia de
5 minutos; si vuelve a conectarse a tiempo, un `rejoin`/`rejoin_group` lo
reintegra a donde estaba sin que nadie más note la diferencia. Una
desconexión momentánea nunca le saca el rol de anfitrión ni lo excluye de
una votación en curso — eso solo pasa si termina siendo expulsado (a mano o
automáticamente, pasada la ventana de gracia). Cuando alguien vuelve a la
lobby de una sala o al menú de un grupo mientras el resto sigue en la
partida, aparece un aviso temporal para que se note
(`apps/web/src/components/ui/Toast.tsx`).

## Selección de juego

La pantalla de inicio (`apps/web/src/components/shell/gamePicker/GamePicker.tsx`) agrupa los
juegos en categorías fijas — Destacados, Juegos rápidos, Palabras e ingenio,
Para la previa, Por equipos, Con su propia temática y Más juegos como cajón
de sastre para lo que no encaje en las anteriores — cada una con su propio header colapsable (arranca expandida) y
una grilla de 2 columnas con tarjetas tipo catálogo (imagen 4:3 arriba,
nombre abajo). Un buscador arriba filtra por nombre o descripción en vivo; al
escribir, las categorías se reemplazan por una única sección de "Resultados".

Cada juego declara su categoría en su propio `index.tsx` con el campo
opcional `category` (`apps/web/src/games/gameTypes.ts`) — si no declara
ninguna, cae en "Más juegos". Los marcados `comingSoon` se muestran igual,
con menor opacidad y un badge "Próximamente", dentro de su categoría real.

Tocar una tarjeta no navega directo al juego: abre un diálogo de preview
(`apps/web/src/components/shell/GameDetailDialog.tsx`) con el nombre, la imagen, la
descripción completa y un botón para confirmar ("Jugar" o "Ver más" si
todavía es `comingSoon`) — cerrarlo con la ✕ o tocando afuera solo descarta
el preview sin elegir el juego.

## Puesta en marcha

Requiere [pnpm](https://pnpm.io/).

```bash
pnpm install
```

Correr backend y frontend en paralelo (dos terminales):

```bash
pnpm dev:backend    # http://localhost:3001 (WebSocket + API)
pnpm dev:frontend   # http://localhost:5173 (Vite, con hot-reload)
```

Abrí `http://localhost:5173`. En dev, el frontend apunta el WebSocket directo
al puerto del backend (`3001`) — ver
`apps/web/src/features/multiplayer/useMultiplayerSocket.ts`.

Para probar el modo multijugador desde otro dispositivo en tu misma red, usá
la IP que muestra Vite (`Network: http://192.168.x.x:5173`) en vez de
`localhost`.

Variables de entorno: ver `apps/server/.env.example` y `apps/web/.env.example`.
El backend valida sus variables al arrancar (`apps/server/src/env.ts`) — un
valor inválido falla explícito, no en silencio.

## Scripts

| Comando                             | Qué hace                                                 |
| ----------------------------------- | -------------------------------------------------------- |
| `pnpm dev:backend`                  | Backend en modo desarrollo (hot-reload con `tsx`)        |
| `pnpm dev:frontend`                 | Frontend en modo desarrollo (Vite)                       |
| `pnpm build:frontend`               | Build de producción del frontend (`apps/web/dist`)       |
| `pnpm start`                        | Levanta el backend en `$PORT`, sirviendo `apps/web/dist` |
| `pnpm lint`                         | ESLint en todo el monorepo                               |
| `pnpm format` / `pnpm format:check` | Prettier                                                 |
| `pnpm test:packages`                | Tests de `packages/*` (Vitest)                           |
| `pnpm test:e2e`                     | Tests e2e con Playwright (necesitan Postgres)            |
| `pnpm test:visual`                  | Tests visuales de componentes (Playwright, sin backend)  |
| `pnpm test:visual:update`           | Regenera las capturas de referencia de los visuales      |

## Tests, tipos y lint

```bash
pnpm --filter @juntada/server test       # node --test — lifecycle de salas/grupos + motores de juego
pnpm --filter @juntada/web test      # vitest — componentes, hook de WebSocket, etc.
pnpm test:packages                        # vitest — reglas puras de packages/*

pnpm --filter @juntada/server test:coverage    # con umbrales mínimos de cobertura
pnpm --filter @juntada/web test:coverage

pnpm --filter @juntada/server typecheck
pnpm --filter @juntada/web typecheck

pnpm lint
pnpm format
```

### Tests E2E (Playwright)

El login es obligatorio, así que los e2e necesitan un Postgres: cada spec
registra sus propias cuentas (ver `tests/e2e/fixtures.ts`). Con uno levantado en el
puerto 5432, por ejemplo con Docker:

```bash
docker run -d -e POSTGRES_PASSWORD=juntada -e POSTGRES_DB=juntada_e2e -p 5432:5432 postgres:16
pnpm exec playwright install chromium   # solo la primera vez
pnpm test:e2e
```

`playwright.config.ts` migra la base y levanta backend y frontend por su
cuenta, y sube el límite de registros del backend (`AUTH_RATE_LIMIT_MAX`) solo
para esa corrida. Para usar otra base: `E2E_DATABASE_URL=postgres://...`.

Los e2e **no corren en el CI** (suman varios minutos a cada push), así que
conviene correrlos en local antes de mergear cambios de auth, navegación,
salas o grupos: es lo único que prueba esos flujos de punta a punta.

### Tests visuales de componentes

`pnpm test:visual` abre cada componente aislado (`apps/web/visual/harness.tsx`,
un caso por `?c=<nombre>`) en un celular (480 px) y en escritorio (1280 px) y
lo compara con una captura de referencia (`apps/web/visual/*-snapshots/`). No necesita
backend ni base de datos. Sirve para migrar estilos (por ejemplo a Tailwind)
sin cambiar cómo se ve: se genera la referencia **antes** de tocar el
componente y después se corre el test. Si el cambio de aspecto es a
propósito, `pnpm test:visual:update` regenera las capturas (revisá el diff de
las imágenes antes de commitear). La primera vez: `pnpm exec playwright
install chromium`.

## Integración continua

`.github/workflows/ci.yml` corre lint, formato, typecheck, el build del
frontend y los tests de backend y frontend en cada push/PR contra `main`,
`staging` y `develop`. Los e2e y los tests visuales no corren en el CI.
`.github/pull_request_template.md` estandariza la descripción de los pull
requests del repo.

## Producción y deploy

En producción, el backend sirve el frontend ya buildeado desde el mismo
proceso (sin CORS, sin dos dominios):

```bash
pnpm build:frontend   # genera apps/web/dist
pnpm start            # levanta el backend en $PORT, sirviendo apps/web/dist
```

### Deploy en Render

El repo incluye `render.yaml`. En [render.com](https://render.com), **New →
Blueprint**, conectar este repo — Render detecta el `render.yaml` y usa:

- **Build:** `pnpm install && pnpm build:frontend`
- **Start:** `pnpm start`
- **Health check:** `/health`

En producción el backend exige `DATABASE_URL` (Postgres) y dos secretos JWT
distintos de 32+ caracteres (`JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`); con
`CORS_ORIGIN` se restringe el origen permitido. `REDIS_URL` (opcional) activa
el snapshot que recupera salas y grupos tras un reinicio, y `SENTRY_DSN`
(opcional) el reporte de errores. Ver `apps/server/.env.example`.

Limitaciones del plan free: el servicio se duerme tras ~15 min sin tráfico
(la próxima visita tarda ~30-50s en despertar). El estado de las partidas
vive en memoria: sin Redis se pierde si el servicio se reinicia, y con Redis
se recupera pero las conexiones WebSocket igual se cortan y los jugadores
reconectan solos. Con estado en memoria solo se puede correr una instancia
del backend.

## Cómo se juega cada juego

### El Impostor

- Un jugador (o varios, configurable) recibe el rol de impostor y no ve la
  palabra real, solo la categoría (si las pistas están activadas).
- El resto ve la misma palabra secreta.
- Cada uno da una pista relacionada, sin decir la palabra directamente.
- Se vota a quién se sospecha; el más votado es eliminado y se revela si era
  o no el impostor.

Configuración disponible: cantidad de impostores (1-3), pistas al impostor
on/off, tiempo límite para dar pistas (0 = sin límite), y qué categorías de
palabras están habilitadas.

### Torneo de Fútbol

Organizador de bracket para sesiones de fútbol entre amigos: sorteo de
equipos y eliminación directa, con estadísticas de goles opcionales.

- Cada jugador queda asignado a un equipo (sorteado con una ruleta o elegido
  a mano) antes de arrancar.
- Se arma un cuadro de eliminación directa: si la cantidad de jugadores no
  es una potencia de 2, algunos pasan directo a la siguiente ronda ("bye").
- Los cruces se pueden reordenar antes de iniciar el torneo.
- Cada partido se resuelve cargando el resultado: goles de cada lado (si se
  activó "contabilizar goles") o directamente quién ganó.
- El ganador de cada cruce avanza a la siguiente ronda hasta que quede un
  solo campeón. Si se contabilizan goles, al final se muestra una tabla con
  goleador y valla menos vencida del torneo.

Disponible en modo local (un dispositivo) y online, cada uno viendo los
cruces y resultados en vivo desde su celular
(`apps/server/src/games/torneo-futbol/engine.ts`).

### Ruleta

Se cargan entradas con un nombre y, opcionalmente, una descripción más larga
(por ejemplo el castigo o la prenda asociada), y se gira una ruleta real
(SVG animado con desaceleración).

Dos modos:

- **Repetir:** se mantienen todas las entradas y se puede girar las veces
  que se quiera. Hay un panel colapsable para ver cuántas veces salió cada
  opción.
- **Eliminación:** la entrada que sale se saca de la ruleta; se muestra el
  listado con el orden en que fueron eliminadas. Cuando queda una sola
  entrada, se corta la ronda y se la destaca como ganadora.

Disponible en modo local (un dispositivo que carga las entradas y gira) y
online (`apps/server/src/games/ruleta/engine.ts`): el anfitrión carga las
entradas y el modo desde el lobby, y es quien gira la ruleta durante la
ronda — el servidor decide cada resultado de forma autoritativa para que
todos vean la misma rueda frenar en el mismo lugar al mismo tiempo. Las
tablas de eliminación y de conteo solo se actualizan una vez que termina la
animación de cada giro, para no arruinar la sorpresa antes de que el
anfitrión confirme y siga.

### Ta-Te-Ti

El clásico 3 en raya, 1v1, en ambos modos:

- **Local:** un solo dispositivo que se pasa por turnos — cada uno toca su
  casillero cuando le toca.
- **Online:** sala de a dos, cada uno desde su celular
  (`apps/server/src/games/tateti/engine.ts`).

En los dos modos se puede repetir la cantidad de partidas que se quiera: el
marcador (victorias de cada uno + empates) se mantiene entre revanchas y
quién arranca alterna en cada partida nueva. En modo online, tanto la
revancha como el reinicio del marcador necesitan que **ambos** jugadores
estén de acuerdo (cada uno confirma su lado antes de que el servidor actúe);
la opción de reiniciar el marcador ni siquiera aparece si ya está en 0-0-0.

### Sintonía

Estilo _Wavelength_: en cada ronda alguien es el "psíquico" y ve un punto
secreto en un dial entre dos conceptos opuestos (por ejemplo "Frío" ↔
"Caliente"). Dice (o escribe) una pista relacionada a ese punto sin
nombrarlo directamente, y el resto adivina por turnos moviendo la aguja. Al
final se revela el objetivo con la marca de cada uno y los puntos ganados.

Antes de cada ronda se puede elegir:

- **Quién es el psíquico:** el sugerido por turno, cualquier otro jugador a
  mano, o al azar.
- **Qué par de conceptos usar:** repetir el de la ronda anterior, uno al
  azar de la base incluida (con vista previa en el dial y la posibilidad de
  volver a sortear antes de confirmar), o escribirlo uno mismo (también se
  previsualiza en vivo en el dial a medida que se escribe).

Puntaje: cada jugador que adivina anota según qué tan cerca cayó su marca
del objetivo (4/3/2/0 puntos según la zona), y el psíquico se lleva la suma
de lo que ganaron entre todos los que adivinaron — así una buena pista vale
tanto como acertarla en persona.

Se juega desde 2 jugadores en adelante, tanto local (un dispositivo que se
pasa por turnos para adivinar) como online
(`apps/server/src/games/sintonia/engine.ts`).

### Limón Limón

Juego de mazo con baraja española (40 cartas, 4 palos): el mazo queda en el
centro de la ronda y, por turnos, alguien lo toca para revelar la carta de
arriba. El grupo decide siempre a mano quién se la queda — el juego nunca
asigna nada solo, solo muestra como referencia el significado de esa carta
puntual (número + palo) para recordar la regla. Las 40 cartas comparten las
mismas reglas entre los 4 palos, con una sola excepción: el 1 de oro duplica
el castigo, mientras que en copa/espada/basto es un castigo simple. Esos
significados son editables antes de arrancar (y desde el lobby en modo
online).

- **Local:** dos variantes. La clásica pasa el dispositivo por turnos y
  permite sumar jugadores en cualquier momento, incluso a mitad de partida.
  La de revelado carta por carta reparte el mazo de a una (se muestra, se
  tapa y se desliza para exponer la siguiente) sin pasar el dispositivo, con
  conteo manual opcional y confirmación antes de cortar la partida antes de
  tiempo — pensada para jugar en ronda sin celular circulando. El mazo se
  dibuja con una pila de cartas boca abajo cuyo grosor refleja cuántas
  quedan de verdad.
- **Online:** cada uno desde su celular
  (`apps/server/src/games/limon-limon/engine.ts`). El anfitrión puede reordenar
  el turno desde el lobby, y decide si el resto puede espiar el puntaje
  durante la ronda o si se revela recién al final.

Cualquier jugador puede votar para terminar la partida antes de vaciar el
mazo — con la mitad de los jugadores online de acuerdo, se corta ahí mismo y
se muestra la tabla tal como está en ese momento (si quedaba una carta
revelada sin repartir, se marca aparte como "sin repartir", no se pierde ni
se le suma a nadie). Al terminar (por mazo vacío o por votación), gana quien
juntó menos cartas.

### Tutifrutti

Stop/Basta clásico: se sortea una letra y todos completan, a contrarreloj (o
hasta que alguien grite "¡Basta!"), una lista de categorías (país, animal,
color, ...) con una palabra que empiece con esa letra. Al terminar, entre
todos marcan con tilde o cruz cada respuesta de los demás antes de sumar
puntos.

- Una palabra válida y no repetida vale 10 puntos.
- Si es la única respuesta válida de toda la categoría, suma un bonus y vale
  20 puntos en total.
- Una palabra repetida con otro jugador vale la mitad.
- Una palabra con votos empatados o con más cruces que tildes no suma
  puntos.

Se juegan varias rondas (configurable por el anfitrión), con el número de
ronda actual siempre visible, y gana quien más puntos acumule. Una vez que
alguien confirma sus respuestas ("Ya terminé") ya no puede seguir
modificándolas, ni siquiera si la ronda sigue abierta para el resto. Volver
al lobby desde la pantalla de resultado pide confirmación, para no cortar la
partida por un toque accidental, y al llegar a la última ronda aparece la
opción de arrancar una partida nueva sin volver al lobby. Al terminar, todos
votan "Ver resultados finales" para abrir el podio; si dos o más empatan en
el primer puesto, juegan una ronda de desempate (solo ellos; el resto mira)
hasta que haya un único ganador. Disponible en modo local (sugerencia de
letra y categorías, sin puntaje) y online, con puntaje y clasificación
completos (`apps/server/src/games/tutifruti/engine.ts`).

### Rayado

Un juego de dibujar y adivinar, por turnos.

- Cada jugador recibe 3 palabras al azar y elige una para dibujar; el resto
  escribe sus intentos en el chat mientras tanto.
- Cuanto más rápido se acierta, más puntos: hay un piso de 60 puntos para los
  primeros aciertos y después el puntaje baja junto con el tiempo restante.
- Quien dibuja suma puntos fijos por cada jugador que le acierta la palabra.
- Se juega por vueltas: todos dibujan la misma cantidad de veces
  (`apps/server/src/games/rayado-libre/engine.ts`).

### Recámara

Un duelo de turnos con una recámara cargada, con vidas e ítems.

- La recámara se carga con entre 3 y 8 cartuchos, reales y falsos mezclados
  en un orden que nadie conoce.
- En su turno, cada jugador se dispara a sí mismo o a otro. Un cartucho falso
  no hace nada (y si fue contra uno mismo, sigue jugando); uno real le saca
  vidas a quien lo recibe.
- Al agotarse la recámara se recarga y todos reciben 2 ítems al azar: lupa,
  cigarrillo, sierra, inversor, ladrón, teléfono y esposas (de un solo uso).
- Gana el último jugador con vidas
  (`apps/server/src/games/recamara/engine.ts`).

### Color Correcto

Aparece un color unos segundos, desaparece, y hay que reproducirlo de memoria
con el selector.

- Cada intento da un puntaje de 0 a 10 según qué tan cerca quedó del color
  real.
- Online, todos adivinan el mismo color a la vez y se revela a todos junto
  con los puntajes; en local, el dispositivo se pasa por turnos.
- Se puede jugar sin límite de rondas (tabla acumulada, y el anfitrión decide
  cuándo terminar) o por una cantidad fija de rondas
  (`apps/server/src/games/color-correcto/engine.ts`).

### ¿Quién Soy?

Cada jugador tiene un personaje o palabra secreta que ve todo el mundo menos
él.

- Las palabras salen de categorías predefinidas o se las escriben entre
  jugadores (y el grupo vota cuál usar).
- Por turnos, cada uno hace una pregunta de sí/no al grupo o intenta
  adivinar; hay tres intentos, y al tercer error se queda sin puntos. También
  se puede rendir.
- Gana quien adivina primero; si dos aciertan en la misma vuelta, empatan
  (`apps/server/src/games/quien-soy/engine.ts`).

## Agregar un juego nuevo

1. **Backend:** crear `apps/server/src/games/<id>/engine.ts` implementando el
   contrato `GameEngine` (`apps/server/src/games/engineTypes.ts`): `createConfig`,
   `startRound`, `maybeAdvance`, `handleAction`, `getPublicRoundView`,
   `getPrivateView`, y opcionalmente `getPhaseTimerEnd`,
   `forceReadyAndAdvance`, `getRevealMessage`, `onPlayerOffline`. Registrarlo
   en `registry.ts`.
2. **Frontend:** crear `apps/web/src/games/<id>/` con `LocalGame`,
   `ConfigPanel`, `RoundView` e `index.tsx` armando el objeto `GameDef`
   (`apps/web/src/games/gameTypes.ts`; ver `games/impostor/index.tsx` como
   referencia). Registrarlo en `apps/web/src/games/registry.ts`.
3. Listo — el juego aparece solo en el menú (local y multijugador), sin
   tocar `App.tsx`, `MultiplayerGame.tsx`, `roomService.ts` ni
   `handlers.ts`.

Mientras se construye, se puede registrar con `comingSoon: true` y
componentes placeholder (`components/game-kit/ComingSoon.tsx`) para que
aparezca en el menú sin ser jugable todavía — así están hoy Trivia, Clave
Secreta y Tiempo Exacto, entre otros. Para bloquear uno ya lanzado mientras
se rehace, `maintenance: true`. Si el juego todavía no tiene ni reglas claras, dejar un
`DESIGN.md` en su carpeta con el contexto (ver
`apps/web/src/games/clave-secreta/DESIGN.md`) para no tener que volver a
explicarlo desde cero más adelante.

## Notas técnicas

- **Persistencia:** las cuentas viven en Postgres; el estado de las
  partidas (salas y grupos) vive en memoria del proceso (`Map`s en
  `apps/server/src/state/roomStore.ts`) y, si hay `REDIS_URL`, un snapshot
  periódico (más uno al recibir `SIGTERM`) lo recupera tras un reinicio.
  `REDIS_NAMESPACE` permite compartir una sola base de Redis entre
  ambientes.
- **Reconexión:** si un jugador pierde la conexión WS, el cliente reintenta
  y se re-asocia a su sala/jugador mediante un mensaje `rejoin` — no pierde
  su lugar en la partida en curso mientras la sala siga viva (grace period
  de 5 minutos). El servidor además hace heartbeat (ping/pong) sobre cada
  conexión para detectar sockets muertos que nunca mandan un `close` limpio
  (celular que se queda sin batería, por ejemplo). Una desconexión momentánea
  nunca le quita el rol de anfitrión a nadie ni lo saca de una votación en
  curso — solo una expulsión real (a mano o por vencimiento de la ventana de
  gracia) lo hace.
- **Validación:** los mensajes WS entrantes se validan con `zod`
  (`packages/shared-types/index.ts`, consumido por
  `apps/server/src/ws/validation.ts`) y hay rate limiting básico por IP en
  `create_room`/`join_room` (`apps/server/src/ws/rateLimiter.ts`) — el servidor
  es público, no confía ciegamente en el cliente. `update_config`, al ser
  genérico para cualquier juego, acepta cualquier clave pero solo valores
  acotados (string/número/boolean, o arrays/objetos de esos primitivos).
- **Errores:** todo error que manda el servidor por WS tiene el mismo shape
  (`{ type: "error", code, message }`, ver `docs/WEBSOCKET.md`), construido en un
  solo lugar (`sendError()` en `apps/server/src/ws/messaging.ts`). Si el
  servidor rechaza una acción durante la ronda, el error se muestra como un
  banner arriba del `RoundView` — se maneja una sola vez en
  `MultiplayerGame.tsx`, ningún juego necesita mostrarlo por su cuenta.
- **Logging:** estructurado con Pino (`apps/server/src/logger.ts`) — JSON en
  producción, formateado y coloreado en dev. Cubre creación/cierre de sala,
  handoff de host, kicks y errores no manejados en un handler.
- **Identidad de jugador:** el nombre se pide una sola vez al abrir la app y
  se guarda en `localStorage`
  (`apps/web/src/features/multiplayer/playerName.ts`), así crear o unirse a
  salas y grupos nunca lo vuelve a preguntar. El servidor no permite dos
  jugadores con el mismo nombre (sin distinguir mayúsculas) dentro de la
  misma sala o grupo; si el join es rechazado por eso, la UI abre ahí mismo
  un campo para cambiarlo y reintentar, sin volver al menú principal. El
  editor de nombre (pastilla + edición en línea) es un único componente
  reutilizable (`apps/web/src/components/shell/NamePillEditor.tsx`) usado tanto en
  la pantalla principal como dentro de una sala o grupo.
- **Avisos temporales:** notificaciones tipo "nube" que aparecen unos
  segundos y se ocultan solas (`apps/web/src/components/ui/Toast.tsx`),
  reutilizadas por cualquier juego para avisos como que alguien volvió a la
  lobby o al grupo mientras el resto sigue jugando.
