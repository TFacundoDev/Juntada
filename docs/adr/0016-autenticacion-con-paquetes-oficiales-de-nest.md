# 0016 — Autenticación con los paquetes oficiales de Nest

- **Estado:** Propuesto
- **Fecha:** 2026-12-11

## Contexto

Falta decidir la autenticación (pendiente en el índice). La preferencia es
usar herramientas probadas antes que escribir auth a mano, que es fuente
típica de fallas de seguridad. NestJS publicó paquetes oficiales de
autenticación y autorización sin dependencias de terceros.

## Decisión

Usar `@nestjs/authentication` y `@nestjs/authorization` en el contexto `cuentas`:

- Guard global: toda ruta requiere sesión salvo las marcadas `@Public()`.
- Contraseñas con `PasswordHasher` (scrypt, verificación en tiempo constante).
- Access tokens cortos + refresh tokens rotativos con detección de robo, guardados en Redis o Postgres.
- Autorización con políticas (`@Can()`).
- Realtime valida el token del jugador contra la api en `onAuth` (ADR 0005).

## Alternativas consideradas

- **Better Auth** — muy completo y agnóstico de framework, pero corre aparte del sistema de guards de Nest.
- **Proveedor externo (Clerk, Supabase Auth)** — menos código, pero costo por usuario y dependencia externa para algo central.
- **Auth propia con `@nestjs/jwt` + bcrypt** — es justo lo que estos paquetes reemplazan.

## Consecuencias

- Positivas: auth integrada con el framework, con las trampas comunes resueltas (enumeración de emails, rotación de tokens).
- Negativas: paquetes jóvenes (versión 0.x); su API puede cambiar.
- Abierto: login social (Google) y magic links, que los paquetes soportan, se deciden después.
- Pendiente de aprobación de Facu.
