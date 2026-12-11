# 0010 — Despliegue en Vercel y Fly.io

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Las conexiones WebSocket de Colyseus necesitan un proceso siempre encendido,
algo que las plataformas serverless no permiten. La web Next.js, en cambio, sí
encaja en serverless.

## Decisión

- `apps/web` → **Vercel** (deploy automático por push, preview por rama).
- `apps/api` y `apps/realtime` → **Fly.io**, una app cada uno, con Docker.
- Subdominios: `juntada.com` (web), `api.` y `play.` (servicios).
- Assets pesados de juegos (modelos, texturas) en un almacenamiento con CDN, no en el repo.

## Alternativas consideradas

- **Todo en Fly.io** — un solo proveedor, pero se pierde la integración nativa de Vercel con Next.
- **Render** — el plan gratuito duerme el servicio y corta las partidas.

## Consecuencias

- Positivas: cada pieza en la plataforma que mejor le encaja.
- Negativas: tres servicios con sus variables de entorno, CORS entre
  subdominios y un costo mensual (bajo) por las máquinas de Fly.io.
