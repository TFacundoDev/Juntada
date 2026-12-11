# Buenas prácticas para profesionalizar Juntada

Lo que un equipo profesional espera de un proyecto, agrupado por área. Cada
punto se aplica cuando se construye esa parte del walking skeleton, no todo de golpe.

## Código

- TypeScript `strict`, sin `any` (lint lo bloquea).
- Lint con reglas de límites entre packages y capas (`eslint-plugin-boundaries`).
- Formato automático (Prettier) y hooks de pre-commit (husky + lint-staged).
- Errores tipados con catálogo de códigos; nunca textos de error libres viajando por red.
- Nombres que explican el _qué_; comentarios solo para el _por qué_.

## Git y revisión

- Ramas cortas por tarea desde `refactor/base-v2` (más adelante, desde `main`).
- Conventional commits en español; PRs chicas con el template y checklist real.
- Protección de rama: no se mergea sin CI en verde.
- `CODEOWNERS` cuando haya más de una persona.

## CI/CD

- CI con Turborepo y caché: lint, typecheck, tests y build solo de lo afectado.
- Preview de web por PR (Vercel) y deploy automático a staging al mergear.
- Producción se promueve manualmente.
- Dependabot o Renovate para actualizar dependencias y avisar vulnerabilidades.

## Tests

- Pirámide: muchos tests de motores, algunos de integración, pocos E2E (skill `testing`).
- Cobertura como señal, no como meta: lo que importa es que cada regla tenga test.

## Seguridad

- Validación con Zod en todos los bordes (HTTP, WebSocket, eventos).
- Variables de entorno validadas al arrancar; secretos nunca en el repo.
- Rate limiting en HTTP y en mensajes de WebSocket.
- Headers de seguridad y CORS restringido.
- Revisar el OWASP Top 10 antes de exponer auth.

## Observabilidad

- Logs estructurados en JSON (Pino) con un id de correlación por pedido o partida.
- Errores a Sentry desde web, api y realtime.
- Métricas básicas: salas activas, jugadores conectados, latencia, errores por minuto.
- Health checks (`/health`) en api y realtime para Fly.io.

## Documentación

- ADR por decisión (`docs/adr/`), README por app y package explicando qué es y cómo correrlo.
- `docs/arquitectura/` como fuente de verdad de estructura y patrones.
- Changelog generado desde los commits cuando haya releases.

## Producto y operación

- Accesibilidad básica (teclado, contraste, labels) en toda la UI.
- Presupuesto de rendimiento: la landing carga rápido en celular; cada juego descarga solo lo suyo.
- Feature flags para probar juegos nuevos en staging antes de mostrarlos.
- Backups automáticos de Postgres y una prueba de restauración.
