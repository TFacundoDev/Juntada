# Skills externas

Copiadas al repo (no instaladas globalmente) para que todo el equipo y todos
los agentes usen la misma versión. No se editan: para actualizar, se vuelve a
copiar desde el origen y se revisa el diff.

| Skill | Origen | Commit | Licencia |
| --- | --- | --- | --- |
| `nestjs`, `nestjs-feature`, `nestjs-data`, `nestjs-auth`, `nestjs-testing`, `nestjs-production` | [nestjs/agent-skills](https://github.com/nestjs/agent-skills) (oficial) | `5e70f0b` | MIT |
| `vercel-react-best-practices`, `vercel-composition-patterns` | [vercel-labs/agent-skills](https://github.com/vercel-labs/agent-skills) | `18e8440` | MIT |

Plugins (se activan desde `.claude/settings.json`, Claude Code pide instalarlos al abrir el repo):

| Plugin | Para qué |
| --- | --- |
| `superpowers` ([obra/superpowers](https://github.com/obra/superpowers), revisado en `22f0b46`) | Flujo base: brainstorming, planes, TDD, revisión (ADR 0011). |
| `context7` | Documentación actualizada y por versión de cada librería. |

## Dónde chocan con nuestras decisiones (mandan las nuestras)

| Externa dice | Nosotros | Por qué |
| --- | --- | --- |
| `nestjs-feature`: carpeta con controller, service y repository | Cuatro capas de Clean (ADR 0013) | Decisión de arquitectura y aprendizaje. |
| `nestjs-feature`: un módulo puede registrar la tabla de otro y consultarla | Prohibido leer tablas de otro contexto (ADR 0014) | Los contextos son dueños de sus datos. |
| `nestjs-feature`: los services lanzan excepciones de Nest | `domain/` y `application/` usan errores tipados propios; el controller o el filtro los traduce a HTTP | `application/` no depende de Nest. |
| `nestjs-feature`: interfaces solo si hay una segunda implementación | Todo gateway es un puerto con interface | Regla de dependencias de Clean. |
| `nestjs`: crea el proyecto con npm | pnpm (ADR 0004) | Monorepo. |
| Superpowers: commits frecuentes en planes y subagentes | Ver `CLAUDE.md`, sección "Commits" | Regla de permiso de Facu. |

Lo que **sí adoptamos** de ellas (mejoras sobre lo que teníamos):

- Zod nativo en Nest (`@Body({ schema })`) en vez de un pipe propio.
- `@nestjs/drizzle` como integración oficial con Drizzle.
- `@nestjs/config` con schema validado al arrancar.
- Reglas de datos: updates y deletes con owner en el `where`, mapear violaciones de unique a 409, paginación por cursor, timestamps en UTC, transacciones cortas.
- `NodeAdapter` en vez de Fastify (ADR 0015).
- `@nestjs/outbox` como implementación del patrón Outbox cuando haga falta (ADR 0014).
- Candidata para auth: `@nestjs/authentication` + `@nestjs/authorization` (ADR 0016, propuesto).
