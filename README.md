# Juntada

Plataforma web de juegos para jugar en grupo, desde el celular, por código de sala.

Esta rama (`refactor/base-v2`) es la **reescritura total de la V2** (ADR 0002).
El código de la versión actual quedó archivado en [`legacy/`](legacy/README.md),
solo como referencia.

## Estado

En construcción. Ya está la base del monorepo (pnpm + Turborepo y
`packages/config`); el CI y el entorno de desarrollo con Docker llegan en las
próximas tareas de la HU-01.

## Comandos

```bash
pnpm install                              # dependencias de todo el monorepo
pnpm turbo run lint typecheck test        # lo mismo que corre el CI
pnpm test:coverage                        # tests con cobertura (mínimos del ADR 0022)
pnpm format                               # Prettier
```

Al hacer commit, Husky corre lint-staged (ESLint + Prettier sobre lo que
cambió). Los límites entre packages (`docs/arquitectura/estructura.md`) los
controla ESLint con `eslint-plugin-boundaries`, configurado en
`packages/config/eslint/limites.js`.

## Dónde leer

- [`CLAUDE.md`](CLAUDE.md): cómo se trabaja en el repo (agentes y skills).
- [`docs/arquitectura/resumen.md`](docs/arquitectura/resumen.md): stack y arquitectura.
- [`docs/adr/`](docs/adr/README.md): decisiones tomadas.
- [`docs/scrum.md`](docs/scrum.md) y [`docs/migracion.md`](docs/migracion.md): cómo se planifica y en qué orden se migra.
- [`docs/aprendizaje/`](docs/aprendizaje/README.md): guías de estudio de cada PR.

## Licencia

Ver [LICENSE](LICENSE).
