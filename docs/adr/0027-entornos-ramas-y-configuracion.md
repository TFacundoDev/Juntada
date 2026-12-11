# 0027 — Entornos, ramas y configuración

- **Estado:** Aceptado · ramas modificadas por 0028
- **Fecha:** 2026-12-11

## Contexto

Ya existen `main` y `staging`, y la V2 vive en `refactor/base-v2`, pero no
está escrito qué corre en cada entorno, cómo fluye el código entre ramas,
dónde viven los secretos ni qué versiones de Node y pnpm se usan.

## Decisión

**Entornos:**

| Entorno | Para qué | Web | api / realtime | Datos |
| --- | --- | --- | --- | --- |
| Local | desarrollar | `pnpm dev` | `pnpm dev` + Docker Compose | Postgres local |
| Preview | revisar un PR | Vercel, uno por PR | los de staging | staging |
| Staging | probar antes de producción | Vercel | Fly.io | base propia, datos de prueba |
| Producción | jugadores reales | Vercel | Fly.io | base de producción con backups |

**Ramas:**

- Hasta la salida a producción (HU-14): `tarea/*` → PR a `refactor/base-v2`.
- En HU-14: `refactor/base-v2` → `staging` → `main`.
- Después: `tarea/*` → PR a `staging` (se despliega a staging) → PR de release a `main` (se despliega a producción).
- `main` y `staging` protegidas: CI verde y aprobación de Facu (ADR 0023).

**Configuración y secretos:**

- Cada app tiene `.env.example` con todas las variables y sin valores reales.
- Cada app valida su entorno con Zod al arrancar; si falta algo, no arranca.
- Secretos reales solo en GitHub, Vercel y Fly; nunca en el repo. Los carga Facu.
- Variables públicas del navegador solo con prefijo `NEXT_PUBLIC_` y nunca secretos.

**Versiones fijadas:**

- Node LTS en `.nvmrc` y `engines`; pnpm en `packageManager` (Corepack).
- Docker, CI y Fly usan esas mismas versiones.

## Alternativas consideradas

- **Git flow con `develop`** — una rama más sin beneficio para un solo desarrollador.
- **Trunk-based directo a `main`** — sin un lugar donde probar antes de producción.
- **Secretos en archivos `.env` compartidos** — se filtran con facilidad.

## Consecuencias

- Positivas: siempre se sabe qué versión corre dónde; los errores de configuración aparecen al arrancar, no en producción.
- Negativas: staging cuesta mantenerlo (una base y dos apps más en Fly).
