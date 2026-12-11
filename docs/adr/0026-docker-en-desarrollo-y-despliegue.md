# 0026 — Docker en desarrollo y despliegue

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

La V2 necesita Postgres y Redis para desarrollar y testear, y la api y el
realtime se despliegan en Fly.io (ADR 0010). Instalar servicios a mano en cada
máquina da versiones distintas ("en mi máquina anda"), y desplegar sin una
imagen reproducible hace que producción difiera de lo probado.

## Decisión

**Desarrollo — Docker Compose** (`docker-compose.yml` en la raíz):

| Servicio | Imagen | Para qué |
| --- | --- | --- |
| `postgres` | versión fijada, con volumen | base de la api |
| `redis` | versión fijada | presencia, caché, escalado de salas |
| `mailpit` | captura correos | probar recuperar contraseña sin mandar mails reales |

- Las apps (web, api, realtime) corren **fuera** de Docker con `pnpm dev`:
  recarga instantánea y debugger sin fricción.
- Perfil opcional `completo` (`docker compose --profile completo up`) que
  levanta también api y realtime desde sus Dockerfiles, para probar como en producción.
- `pnpm dev:infra` levanta los servicios; `.env.example` apunta a ellos.
- Los tests de integración usan una base aparte (`juntada_test`) en el mismo contenedor.

**Despliegue — un Dockerfile por app de servidor** (`apps/api/Dockerfile`, `apps/realtime/Dockerfile`):

- Multi-stage: `turbo prune <app> --docker` → instalar dependencias → build →
  imagen final solo con lo necesario para correr.
- Imagen final con Node en la misma versión que `.nvmrc`, usuario sin
  privilegios, `HEALTHCHECK` contra `/health`, sin secretos adentro.
- Fly.io construye desde esos Dockerfiles. El CI construye las imágenes en
  cada PR que toque esas apps (sin publicarlas) para detectar roturas.
- La web no usa Docker: la despliega Vercel (ADR 0010).

## Alternativas consideradas

- **Todo dentro de Docker también en desarrollo** — recarga más lenta y debugger más incómodo.
- **Servicios instalados a mano** — versiones distintas por máquina.
- **Servicios en la nube para desarrollo** (Neon, Upstash) — depende de internet y de cuentas externas.
- **Buildpacks de Fly sin Dockerfile** — menos control sobre la imagen y el monorepo.

## Consecuencias

- Positivas: un solo comando levanta todo lo que la app necesita; la imagen probada en CI es la que se despliega.
- Negativas: hace falta Docker Desktop (o Docker Engine en Linux) para desarrollar; las imágenes hay que mantenerlas actualizadas.
