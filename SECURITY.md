# Política de seguridad

## Cómo reportar una vulnerabilidad

**No abras un issue público.** Usá el reporte privado de GitHub (si el enlace no funciona todavía, contactá por
privado al responsable del repositorio):
[Security → Report a vulnerability](https://github.com/TFacundoDev/juntada/security/advisories/new).

Incluí, si podés:

- qué falla y qué impacto tiene (por ejemplo, acceso a cuentas o salas ajenas),
- los pasos para reproducirlo,
- la versión o el commit donde lo viste.

Respondemos en unos pocos días y te avisamos cuando esté corregido.

## Alcance

Entra en alcance el backend (`legacy/apps/server/` en la V1, `apps/api` y `apps/realtime` en la V2: autenticación, WebSocket, API), el
frontend (`apps/web/`) y la configuración de despliegue (`.github/`, Docker y CI).

Quedan fuera los ataques de denegación de servicio por volumen, la ingeniería
social y los problemas de dependencias de terceros ya reportados a su autor.

## Versiones con soporte

Solo la última versión desplegada desde `main`.

## Qué ya está implementado

- Contraseñas con argon2id; tokens de refresh guardados solo como hash, con
  rotación y detección de reuso.
- Access token de 15 minutos; el refresh viaja en una cookie `httpOnly`.
- Validación con zod de todo mensaje WebSocket, límites de tamaño y de
  frecuencia por IP.
- Content-Security-Policy, Helmet y CORS restringido en producción.
- Dependabot para las actualizaciones de dependencias (`.github/dependabot.yml`).

## Todavía no implementado

- Escaneo automático con CodeQL y `pnpm audit` en el CI.
- Recuperación de contraseña por email (desactivada a propósito hasta contar
  con un dominio propio para los mails).

El detalle y el orden en que se van a encarar están en
[`legacy/docs/MEJORAS_PENDIENTES.md`](legacy/docs/MEJORAS_PENDIENTES.md).
