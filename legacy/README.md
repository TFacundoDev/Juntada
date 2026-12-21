# legacy/ — código de la V1 (solo referencia)

Acá vive el código de la versión actual de Juntada, archivado con `git mv`
para que conserve su historial (`git log --follow legacy/<ruta>`).

- **No se modifica ni se ejecuta.** No tiene lint, formato, typecheck ni CI.
- **Para qué sirve:** consultar cómo funciona hoy un juego o una pantalla al
  migrarlo a la V2 (`docs/migracion.md`).
- **Cuándo se borra:** al migrar el último juego (ver `docs/migracion.md`).

| Carpeta | Qué hay |
| --- | --- |
| `apps/` | Frontend (React + Vite) y backend (Express + WebSocket) de la V1 |
| `packages/` | Lógica compartida y tipos de la V1 |
| `tests/` | E2E y tests visuales de la V1 |
| `openspec/` | Specs de la V1 |
| `docs/` | Documentos de la V1 (analytics, websocket, plan de migración viejo…) |
| `README-v1.md` | El README original de la V1 |
| Raíz | Configs viejas: `package.json`, lockfile, ESLint, Prettier, Vitest, Playwright, Husky, `render.yaml` |
