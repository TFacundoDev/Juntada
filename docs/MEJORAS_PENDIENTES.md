# Mejoras pendientes

Cuestiones detectadas en una revisión de seguridad/mantenibilidad del backend. Ninguna es urgente para el tamaño actual del proyecto — quedan como radar para cuando crezca en usuarios simultáneos o en complejidad.

Reorganización de juegos (motor/hooks/CSS por juego, siguiendo el criterio de Recámara) tiene su propio documento aparte: `docs/REORGANIZACION_JUEGOS.md`.

## ✅ Observabilidad — resuelto

Sentry integrado (`apps/server/src/sentry.ts`), captura excepciones no manejadas y errores de handlers WS. Notifica por mail y Discord. Opcional vía `SENTRY_DSN` — no-op si no está seteada.

## ✅ Persistencia — resuelto

Snapshot periódico a Redis (`apps/server/src/state/persistence.ts`): rooms/groups sobreviven a un reinicio del servidor (deploy, sleep del free tier). Opcional vía `REDIS_URL` — no-op si no está seteada. `REDIS_NAMESPACE` permite compartir una sola base de Redis entre staging y producción sin que se pisen los datos.

Probado de punta a punta en local y en un ambiente real de Render (staging): sala creada → redeploy forzado → sala recuperada intacta.

**Limitación conocida (aceptada, no un bug)**: las conexiones WebSocket activas igual se cortan en el reinicio — los jugadores reconectan solos vía `rejoin`/`rejoin_group` (ya mejorado con backoff, contador de intentos y botón de reintento manual). Hay una ventana chica de pérdida entre el último snapshot (~20s) y un crash abrupto no gracioso — mitigado guardando también en `SIGTERM`.

## ✅ Testing — resuelto (actualizado)

518 tests backend, 1289 tests frontend y 21 tests E2E (2026-10-06) con Playwright (`tests/e2e/`, raíz del monorepo) que cubren flujos reales de punta a punta: registro e inicio de sesión por pantalla, dos jugadores reales en el mismo grupo, una ronda completa de Rayado Libre, Tutifrutti (con podio final y desempate) y Recámara, la reconexión por WebSocket y el "atrás" del navegador en medio de una partida.

El CI corre lint (con tope de 0 warnings), formato, typecheck, build y los tests unitarios. **Los E2E no corren en el CI**: necesitan Postgres y suman varios minutos a cada push, y se decidió dejarlos afuera. Se corren en local antes de mergear cambios de auth, navegación, salas o grupos (ver "Tests E2E" en el `README.md`).

## Escalado horizontal — sigue pendiente, deliberadamente fuera de alcance

Con estado en memoria no se puede correr más de una instancia del backend (los sockets de un jugador deben estar en el mismo proceso que su sala). El snapshot a Redis resuelve la persistencia entre reinicios, pero **no** convierte a Redis en la fuente de verdad en vivo — para eso habría que reescribir el flujo de lectura/escritura de todos los handlers y motores de juego a async, un cambio grande con riesgo real de bugs de condición de carrera (se evaluó y se descartó a propósito, ver conversación de implementación de Redis).

Mientras se use una sola instancia (que es el caso hoy) está bien; si algún día hace falta escalar por carga real, esto se vuelve un bloqueante.

## Rate limiting HTTP en memoria — limitación conocida, aceptada

`apps/server/src/app.ts` usa `express-rate-limit` con el store por defecto (en memoria del proceso). Funciona bien con una sola instancia (el caso hoy), pero si algún día se escala a más de una instancia detrás de un load balancer, cada una lleva su propio conteo — un atacante podría esquivar el límite repartiendo pedidos entre instancias. Solución cuando haga falta: un store compartido (Redis, ya soportado opcionalmente en el proyecto) en vez de memoria.

## ✅ Content-Security-Policy — resuelto

`helmet` corre en `apps/server/src/app.ts` con una CSP propia: `script-src 'self'` (la app no tiene scripts inline ni de terceros), `connect-src` con `ws:`/`wss:` para el socket, Google Fonts como único origen externo y `object-src 'none'`. La única concesión es `style-src 'unsafe-inline'`, necesaria por los `style={{...}}` de React; no permite ejecutar scripts. Si el styling migra por completo a Tailwind, se puede quitar.

**Pendiente de verificar:** probar una partida online de Recámara (usa `dangerouslySetInnerHTML`) y confirmar en staging que Google Fonts carga bajo la política.

## Imágenes de juegos — servicio externo (decidido, a futuro)

**Decisión (2026-10-06):** las imágenes de los juegos van a pasar a un servicio externo (Cloudinary, Cloudflare Images o similar). No es para ya: hasta que se encare como trabajo propio, siguen en el repo con el flujo de la skill `assets-imagenes-juego` (webp en `games/<juego>/assets/`), y cuando se migre se hace para todos los juegos a la vez, no de a uno.

Hoy solo Impostor tiene imágenes propias, bundleadas en el repo (`games/impostor/assets/`, ~64KB en total). A medida que se le vayan agregando imágenes juego por juego (28 juegos en total), conviene evaluar un servicio como Cloudinary o Cloudflare Images en vez de seguir bundleando binarios en git: CDN + optimización automática de formato/calidad, sin cargar ese peso en el build ni en el backend de Render (plan free). Trade-off: dependencia externa — si el servicio tiene un downtime o se llega al límite del tier gratuito, esas imágenes puntuales fallan (a diferencia de un asset bundleado). Conviene arrancar este patrón pronto, antes de que sea una migración de 28 juegos a la vez.

## Cuentas de usuario, stats y grupos de amigos — plan a futuro, requiere una base de datos real

Hoy no hay usuarios ni datos persistentes por jugador — todo el estado (salas, grupos) es efímero en memoria con Redis solo como snapshot de recuperación (TTL 24hs, sin schema). El día que se implemente registro de usuarios, historial de victorias por juego y grupos de amigos persistentes, **no** conviene estirar el mecanismo de Redis actual para esto (está diseñado para estado efímero de partidas en curso, no para registros permanentes).

Recomendación para cuando llegue ese momento:

- **Postgres** para todo lo relacional/persistente (usuarios, victorias, membresías de grupo) — Render tiene Postgres administrado, o **Supabase** (Postgres + autenticación lista de fábrica).
- Redis sigue haciendo exactamente lo que hace hoy (snapshot de salas en vivo) — son dos trabajos distintos, no se mezclan.
- Auth: evitar programar un sistema de contraseñas propio desde cero (fuente típica de bugs de seguridad en proyectos chicos) — usar Supabase Auth, Clerk, o login sin contraseña (magic link) en su lugar.
- Los datos estáticos de juego (palabras, categorías — `packages/*-data`) siguen como están, versionados en código: no son candidatos a mover a esta base de datos, son configuración de contenido, no datos de usuario.

Este es un proyecto propio, no una mejora incremental — planificarlo aparte cuando se decida encarar.

## Otros temas mencionados, sin implementar

- **Dominio propio** (ej. `juntada.com` vía Cloudflare) — puramente cosmético, no afecta rendimiento. Costo aproximado: 10-15 USD/año.
- **Plan pago de Render** — mejora rendimiento real (no se duerme, más RAM/CPU). Costo aproximado: 7-25 USD/mes según el tier. Independiente de comprar un dominio.
- **Docker** — no resuelve ningún problema funcional hoy (Render ya buildea el proyecto Node sin él), pero es una inversión de aprendizaje/portabilidad válida si en algún momento interesa como ejercicio.

## Infraestructura planificada (anotado el 2026-10-06)

Decididas por el propietario, sin fecha. Son tareas con partes que se hacen afuera del repo (cuentas, DNS, paneles), así que van en orden y de a una.

- [ ] **Docker para desarrollo local y para despliegue.**
  - Local: un `docker-compose.yml` que levante Postgres y Redis (hoy el E2E pide un Postgres a mano) y, si conviene, el backend y el frontend, para que `pnpm dev` y los E2E no dependan de lo que cada uno tenga instalado.
  - Despliegue: un `Dockerfile` del backend (multi-stage, con pnpm y el workspace) que sirva para Render, Fly o cualquier otro host. Es la base de la migración a Fly.
- [ ] **Migrar el backend de Render a Fly.io.** Se hace después del Dockerfile. Pendientes: crear la app en Fly (`fly.toml`), pasar los secretos (`DATABASE_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `REDIS_URL`, `CORS_ORIGIN`, `SENTRY_DSN`), decidir dónde queda Postgres y Redis, y probar primero en `staging` (el `REDIS_NAMESPACE` evita que se pisen los datos). Una sola instancia: el estado sigue en memoria (ver "Escalado horizontal"). Al cambiar el host, revisar `trust proxy`, el healthcheck `/health` y que el WebSocket aguante.
- [ ] **Separar las bases de datos de `staging` (pruebas) y de producción.** Hoy no deberían compartir datos: las cuentas de prueba no tienen que mezclarse con las reales, y una migración probada en `staging` no puede tocar la base de producción.
  - Postgres: una base (o proyecto) distinta por ambiente, cada una con su `DATABASE_URL`. Correr `db:migrate` primero en `staging` y recién después en producción.
  - Redis: hoy se comparte una sola base con `REDIS_NAMESPACE` distinto por ambiente. Es lo mínimo; lo más limpio es una instancia por ambiente.
  - Secretos JWT distintos por ambiente, así un token de `staging` no sirve en producción.
  - Verificar antes qué base usa hoy `staging` (panel de Render) para no dejar datos de prueba mezclados con los reales. Conviene resolverlo junto con Docker y Fly, para configurar cada ambiente una sola vez.
- [ ] **Subdominio propio para la app.** Alternativa más barata que el dominio completo: un subdominio gratuito o uno de un dominio ya existente, apuntado al frontend y al backend por DNS. Al tenerlo: actualizar `CORS_ORIGIN` y `APP_URL`, y después se puede verificar en Resend para la recuperación de contraseña. Conviene hacerlo junto con la migración a Fly, para cambiar las URLs una sola vez.

## Seguridad — auditoría del 2026-09-29

### ✅ Resuelto

- **IP real del cliente:** `trust proxy = 1` en `app.ts`, y en el WebSocket la IP sale de la última entrada de `x-forwarded-for` (la primera la puede escribir el cliente).
- **CORS** apagado en producción sin `CORS_ORIGIN`.
- **Validación de env en producción:** exige `DATABASE_URL` y dos secretos JWT distintos de 32+ caracteres.
- **Login** sin filtración por timing (hash dummy si el usuario no existe).
- **Refresh token** consumido de forma atómica, con detección de reuso (revoca todas las sesiones, con 10s de gracia para dos pestañas).
- **JWT** fijado en HS256, códigos de sala con `crypto.randomInt` y límites de entrada en registro y login.

### ✅ Confirmado por el propietario

- `DATABASE_URL`, `JWT_ACCESS_SECRET` y `JWT_REFRESH_SECRET` ya están cargados en Render (2026-09-29). Como el servidor en producción exige secretos de 32+ caracteres y distintos entre sí, alcanza con que no se acorten al rotarlos.

### Pendiente

- Los mensajes `username_taken` y `email_taken` del registro permiten enumerar cuentas; ocultarlos requiere verificación de email.
- Chequeo de contraseñas comunes o filtradas. **Postergado a futuro (2026-10-03):** hoy la app no guarda datos lo bastante sensibles como para justificarlo. Cuando se retome, empezar con una lista local de contraseñas comunes (un `Set` cargado al arrancar, error `password_too_common` en el registro y en el cambio de contraseña); sumar HaveIBeenPwned (k-anonymity) solo si hace falta más cobertura.
- Fijar las GitHub Actions por SHA en vez de por tag. **Postergado a futuro (2026-10-03):** la seguridad no es la prioridad actual (la app no guarda información confidencial). Qué es: reemplazar `uses: actions/checkout@v4` por el hash del commit (`@<sha> # v4`) para que nadie pueda mover el tag a código malicioso. Requiere editar workflows desde la web de GitHub (permiso `workflow`); Dependabot ayuda a actualizar los SHA.
- Lo que depende de GitHub, del permiso `workflow` y de la recuperación de contraseña está en "Pendientes para retomar", más abajo.

## Pendientes para retomar (anotado el 2026-09-29)

Nada de esto es necesario para que la app funcione: son mejoras y orden. Están ordenadas de más a menos convenientes.

### Antes de llevar `develop` a `staging` o `main`

- [ ] **Probar en `staging` después del deploy:** iniciar sesión, crear un grupo y jugar una partida. `staging` está atrás de `develop` y todavía no tiene los cambios de seguridad (CORS, CSP, refresh tokens) ni las dependencias nuevas (`drizzle-orm` 0.45, React Router 7).
- [ ] **Verificar la CSP** (viene de la auditoría): una partida online de Recámara (usa `dangerouslySetInnerHTML`) y que Google Fonts cargue bajo la política.
- [ ] **Llevar los cambios a `main`** por último, una vez probados en `staging`. Hoy `main` no tiene nada de esto, así que producción no cambió.

### Seguridad y cuentas

- [ ] **Escaneo de seguridad de GitHub** (Settings → Code security): activar Dependabot alerts, Dependabot security updates, Secret scanning con Push protection y **Private vulnerability reporting** (el link de reporte del `SECURITY.md` lo necesita). En repos privados algunas opciones dependen del plan.
- [ ] **Code scanning con CodeQL:** Settings → Code security → Code scanning → Set up → Default (2 clics, no requiere archivo de workflow).
- [ ] **Audit de dependencias en el CI:** agregar a `.github/workflows/ci.yml` `permissions: contents: read` y el paso `pnpm audit --prod --audit-level=high`. Requiere el permiso `workflow`, pero se puede editar directo desde la web de GitHub. Ojo: un aviso alto nuevo hace fallar el CI de cualquier pull request.
- [ ] **Recuperación de contraseña (hoy apagada):** comprar un dominio y verificarlo en Resend → Domains (registros DNS SPF y DKIM) → configurar `RESEND_API_KEY`, `MAIL_FROM` y `APP_URL` en Render → prender `PASSWORD_RESET_ENABLED=true` en el backend y `VITE_PASSWORD_RESET_ENABLED=true` en el frontend (esta última tiene que estar antes del build, porque Vite la incorpora al compilar).
- [ ] **Protección de ramas (`main`, `staging`):** no está disponible en un repo privado con el plan gratuito de GitHub (requiere plan pago o repo público). Mientras tanto no hay forma de bloquear force-push ni de exigir el CI, y el archivo `.github/CODEOWNERS` no tiene efecto. Si se cambia de plan: ruleset con pull request obligatorio (0 aprobaciones siendo un solo desarrollador), check `test-and-build` obligatorio y force-push bloqueado; dejar `develop` sin protección.

### Calidad de código y tests

- [ ] **E2E en el CI, opcional:** si algún día se quiere una red de seguridad sin frenar cada push, correrlos una vez por noche (`schedule`) o solo en pull requests hacia `main`. Necesita un servicio Postgres en el job.
- [x] **Cobertura mínima de tests (2026-10-03):** hay `pnpm test:coverage` en backend (`node --test`, umbrales 94% líneas / 79% ramas / 86% funciones sobre una base de 95.0 / 80.2 / 87.3) y en frontend (vitest, umbrales 85 / 83 / 73 / 85 sobre una base de 86.5 / 84.7 / 74.5). Falta **sumar el paso al CI** (`ci.yml` pide el permiso `workflow`, editar desde la web de GitHub): reemplazar los pasos de tests por `pnpm --filter @juntada/server test:coverage` y `pnpm --filter @juntada/web test:coverage`. Al subir la cobertura, subir también los umbrales.
- [x] **Tests de backend faltantes (2026-10-03):** `ws/messaging.ts`, `ws/rateLimiter.ts` y `rooms/rosterUtils.ts` ya tienen tests, y `ws/groupHandlers.ts` cubre `leaveInstance`, `leaveGroup`, `kickMember` y `rejoinGroup`.
- [x] **Duplicación del auto-kick sala/grupo (2026-10-06):** `scheduleOfflineKick` (`ws/shared.ts`) concentra las reglas de cuándo expulsar a alguien desconectado (sigue offline, la sala/grupo existe, hay otro conectado); `schedulePlayerKick` y `scheduleGroupMemberKick` solo dicen qué hacer al expulsar.
- [x] **Catálogo de mensajes de error (2026-10-06):** `ENGINE_ERRORS` (`games/engineTypes.ts`) lo usan ya los 9 engines con mensajes repetidos (mínimo de jugadores, "No hay categorías activas") y `ws/roomHandlers.ts`; los de sala/grupo ("El servidor está lleno", "Juego desconocido") viven en `rooms/constants.ts` (`ROOM_ERRORS`) y el de rate limit en `ws/server.ts`. Se unificó la redacción de "Se necesitan al menos N jugadores" (antes también "Necesitás al menos…"). Los mensajes de un solo uso siguen como literal a propósito.
- [x] **Fases de sala (2026-10-06):** `ROOM_PHASE` (`shared-types`) suma `ROUND` junto a `LOBBY` y `RESULT`, y cada engine define un `PHASE` local con sus fases propias (`writing`, `guess`, `playing`…), como ya hacía Rayado Libre. Ya no quedan comparaciones de fase con texto suelto en `apps/server/src`. `Room.phase` sigue siendo `string`.
- [x] **Constante de vencimiento duplicada (2026-10-06):** la cookie de refresh usa ahora `REFRESH_TOKEN_TTL_MS` exportada por `tokenService.ts`.
- [x] **`require("../env")` mezclado con `import` (2026-10-06):** los 4 archivos (`auth/index.ts`, `auth/mail/resendMailer.ts`, `auth/service/tokenService.ts`, `db/client.ts`) usan `import { env }`.
- [x] **`resetProgress` en `torneo-futbol` y `recamara` — no hacía falta (2026-10-03):** ambos guardan todo su estado en `room.round`, y "Volver al lobby" (`backToLobby`) ya lo pone en `null`; no hay puntaje ni historial que sobreviva fuera de ahí. El hook es opcional justamente para esos casos.
- [x] **`try/catch` en las lecturas de `userRepository` — descartado (2026-10-03):** el `try/catch` de `createUser` y `updateProfile` existe solo para traducir el error de clave única (`23505`) a `username_taken`/`email_taken`; las lecturas no tienen nada que traducir, así que envolverlas sería un `catch` que relanza lo mismo. Express y Sentry ya capturan el error como 500.
- [x] **Tests visuales de componentes (2026-10-06):** `pnpm test:visual` (`apps/web/visual/`, `apps/web/visual/harness.tsx`, `playwright.visual.config.ts`) compara capturas de los avisos y diálogos (toast, banner de error, confirmar/avisar, QR, compartir enlace, escáner, bienvenida, actualización, error de carga, reglas y detalle de un juego) sin backend ni Postgres. Las referencias se generaron desde el código anterior a la migración, así que prueban que no cambió nada. Falta, opcional: correrlos en el CI (requiere el permiso `workflow`) y sumar casos a medida que se migren más componentes.
- [ ] **Migrar CSS a Tailwind** (skill `frontend-deuda-tecnica`), de a poco y atado a cada archivo que se toque: quedan 75 archivos con `style={{}}` y 27 `.css` sueltos (2026-10-06, ya migrados Toast, ErrorBanner, ConfirmDialog, AlertDialog, DialogFrame, QRDialog, QRScannerDialog, ShareLinkDialog, QRCode, icons, WelcomeDialog, AppUpdateOverlay, GameLoadErrorBoundary, GameRules y GameDetailDialog; Avatar y Spinner ya solo usan `style` para valores dinámicos; medirlo con `grep -rl "style={{" apps/web/src`). Cuando no quede ninguno, se puede quitar `'unsafe-inline'` de `style-src` en la CSP.
- [x] **"17 juegos sin ningún test propio" — no aplica (2026-10-06):** ahorcado, bomba, clave-secreta, confesiones-anonimas, emoji-pelicula, mas-probable, memotest, mimica, reaccion, riel-salvaje, spam-tap, termina-historia, tiempo-exacto, trivia, ultimo-en-tocar, verdad-o-reto y yo-nunca son placeholders "Próximamente" (`comingSoon: true`, solo un `index.tsx` con nombre e ícono): no tienen lógica que testear. Los tests llegan cuando se construya cada uno (lo exige la skill `nuevo-juego-frontend`).
- [x] **`CORS_ORIGIN` en desarrollo (2026-10-06):** confirmado con el servidor real: sin `CORS_ORIGIN`, el WebSocket rechazaba (`1008 Origin not allowed`) tanto a Vite en `localhost:5173` como a un celular entrando por la IP de la red, aunque el HTTP sí lo dejaba pasar. Ahora el socket sigue la misma política que el HTTP (`apps/server/src/ws/origin.ts`): en desarrollo acepta cualquier origen y en producción exige `CORS_ORIGIN` o el mismo host. La nota de `.env.example` quedó corregida.

### Otros

- [ ] **Copias locales:** después de las reescrituras de historial cambiaron los hashes de `develop` (la última el 2026-10-03, al corregir autor y mensaje de 3 commits) y `staging`. En cada copia: `git fetch origin && git checkout develop && git reset --hard origin/develop` (hacer `git stash` antes si hay cambios sin commitear).
- [x] **Podio (`PodiumBoard`) dentro de una partida completa de Tutifrutti (2026-10-06):** verificado con `tests/e2e/tutifruti-podio-final.spec.ts` (dos jugadores reales, una ronda, voto de "Ver resultados finales"; anfitrión en escritorio y el otro en celular de 390 px): el podio aparece en las dos pantallas, sin scroll horizontal. El "(vos)" que se cortaba en escritorio ("Ana_axoi (v…") ya se corrigió: ahora se trunca el nombre y la marca queda entera.
- [ ] **Dependabot (desactivado):** se quitó `.github/dependabot.yml` porque generaba demasiadas ramas y PRs. Para retomarlo: recuperar el archivo del historial (`git show 2294936:.github/dependabot.yml`), agrupar también las GitHub Actions, ignorar los saltos mayores de `react` y `vite`, bajar `open-pull-requests-limit`, y llevarlo a `main` (Dependabot solo lee la rama por defecto). Para que deje de actuar del todo, el cambio también tiene que llegar a `main`.
- [ ] **Commits firmados ("Verified"), opcional:** hoy ningún commit propio está firmado (solo los merges hechos desde la web de GitHub salen "Verified"). Si algún día importa: subir una clave SSH de firma en GitHub (Settings → SSH and GPG keys → Signing Key) y activar `commit.gpgsign true` con `gpg.format ssh` en la máquina local. Decidido el 2026-10-03 dejarlo como está.
