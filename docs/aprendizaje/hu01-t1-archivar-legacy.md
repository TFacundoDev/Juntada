# HU-01 · T1 — Archivar el código viejo en `legacy/`

## Qué se hizo y por qué

Se movió **todo el código de la V1** a la carpeta `legacy/` con `git mv`
(comando de git que mueve archivos y deja registrado el movimiento). La raíz
queda limpia para construir la V2 desde cero (ADR 0002), pero el código viejo
sigue a mano para consultarlo al migrar cada juego.

## Antes y después

```mermaid
flowchart LR
  subgraph Antes["Raíz antes"]
    A1[apps/] --- A2[packages/] --- A3[tests/] --- A4[openspec/]
    A5[configs: package.json, eslint, vitest, playwright, husky, render.yaml]
    A6[docs/ V1 + V2 mezclados]
  end
  subgraph Despues["Raíz después"]
    B1[docs/ solo V2]
    B2[.claude/ .github/]
    B3[CLAUDE.md README.md LICENSE SECURITY.md .gitignore]
    B4[legacy/ todo lo de la V1]
  end
  Antes -->|git mv| Despues
```

## Cómo conserva el historial `git mv`

```mermaid
sequenceDiagram
  participant Dev as Vos
  participant Git
  Dev->>Git: git mv apps legacy/
  Git-->>Git: guarda el contenido igual, con otra ruta
  Dev->>Git: git log --follow legacy/apps/...
  Git-->>Dev: commits de antes y después del movimiento
```

Git no guarda "movimientos": guarda fotos del contenido. Como el contenido de
cada archivo no cambió, git **detecta el renombre** (rename detection, la
comparación de contenido entre la ruta vieja y la nueva) y `--follow` sigue el
historial a través de él.

## Archivos para leer, en orden

1. `legacy/README.md` — qué hay y reglas (no se toca, no se ejecuta, se borra al final).
2. `README.md` — el nuevo README de la V2.
3. (El CI viejo solo corre en PRs a main/staging, no en esta rama; se reescribe en la T3.)
4. `.gitignore` y `SECURITY.md` — rutas actualizadas.

## Conceptos nuevos

- **`git mv`**: mover o renombrar archivos registrando el cambio en git.
- **`git log --follow`**: ver el historial de un archivo aunque haya cambiado de ruta.


## Decisiones tomadas

- Las configs de raíz (`package.json`, lockfile, ESLint, Prettier, Vitest,
  Playwright, Husky) también van a `legacy/`, porque la tarea pide que en la raíz
  queden solo docs/, .claude/, .github/ y los archivos base. La T2 crea las nuevas.
- El README viejo se guardó como `legacy/README-v1.md`.
- Sin `package.json` en la raíz no hay lint ni formato que corra sobre `legacy/`;
  cuando la T2 los cree, deben ignorar `legacy/`. El CI viejo se reescribe en la T3.

## Autoevaluación

1. ¿Por qué `git mv` y no copiar y borrar?
2. ¿Qué comando usarías para ver quién cambió por última vez `legacy/apps/web/src/main.tsx` antes del movimiento?
3. ¿Qué tendría que pasar para borrar `legacy/`?
