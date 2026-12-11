# Plan de migración a la V2

## Prioridades (en este orden)

1. **Base de la V2:** monorepo, CI, protocol, realtime, web (walking skeleton con tateti).
2. **Paridad de plataforma:** cuentas (registro, login, recuperar contraseña), modo local, PWA, staging.
3. **Migrar los juegos en producción**, cada uno con rediseño visual.
4. **Salida a producción:** importar usuarios, observabilidad, corte.
5. **Recién después**, funcionalidades nuevas (invitado, estadísticas, salas públicas, app de escritorio) y juegos nuevos.

## Inventario del proyecto actual

| Estado hoy | Juegos | Qué se hace |
| --- | --- | --- |
| En producción | Recámara, Tutifrutti, Rayado Libre, Impostor, Color Correcto | Se migran (HU-09 a HU-13), en ese orden |
| En mantenimiento | Limón Limón, Quién Soy, Ruleta, Sintonía, Tateti, Torneo de Fútbol | Facu decide uno por uno: migrar, rediseñar o descartar |
| "Próximamente" | 19 placeholders sin implementar | Juegos nuevos, después de la salida a producción |

Además se migra: cuentas (hashes argon2id), recuperar contraseña, PWA, Sentry y analytics.

## Cómo se migra un juego

1. **Motor y protocol:** las reglas se reescriben como motor puro, reutilizando datos y lógica de `legacy/packages/*` cuando sirven.
2. **Sala online** en Colyseus.
3. **🎨 Mockups de Facu:** Facu diseña el rediseño visual y deja los mockups en `docs/disenos/<juego>/` (imágenes, HTML o link a Figma en un `README.md`). Puede partir de los planes visuales y referencias viejas de `legacy/`.
4. **Pantallas según los mockups**, con el sistema nuevo (Tailwind, shadcn, `GameSession`), modo local si el juego lo tenía, y E2E.

**Paridad funcional:** las reglas y modos del juego viejo se mantienen. Las mejoras de reglas van en historias aparte.

## Mientras se esperan los mockups

Las tareas de motor y sala de los juegos siguientes no dependen del diseño:
la tarea programada puede avanzar con ellas mientras Facu prepara los mockups.
Las pantallas de un juego nunca se implementan sin su tarea 🎨 tildada.
