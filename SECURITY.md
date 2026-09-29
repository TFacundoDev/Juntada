# Política de seguridad

## Cómo reportar una vulnerabilidad

**No abras un issue público.** Usá el reporte privado de GitHub:
[Security → Report a vulnerability](https://github.com/TFacund0/Juntada/security/advisories/new).

Incluí, si podés:

- qué falla y qué impacto tiene (por ejemplo, acceso a cuentas o salas ajenas),
- los pasos para reproducirlo,
- la versión o el commit donde lo viste.

Respondemos en unos pocos días y te avisamos cuando esté corregido.

## Alcance

Entra en alcance el backend (`backend/`: autenticación, WebSocket, API), el
frontend (`frontend/`) y la configuración de despliegue (`render.yaml`, CI).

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
- Dependabot, `pnpm audit` y CodeQL en CI.
