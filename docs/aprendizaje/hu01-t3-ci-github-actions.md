# HU-01 · T3 — CI con GitHub Actions

## 1. En una frase

Cada PR hacia `refactor/base-v2` se revisa solo: GitHub corre formato, lint, tipos, tests, build y cobertura **de lo que cambió**, y muestra un ✔ o una ✘ antes de que lo mergees.

## 2. Dónde encaja

- Historia **HU-01 · E1**, tarea **T3**. Usa las tareas de Turborepo que dejó la T2; la T4 suma Docker y fija la versión de Node.
- ADRs: **0023** (CI), **0022** (mínimos de cobertura), **0028** (`main` no se toca: este CI no despliega nada).

## 3. Arquitectura

```mermaid
flowchart LR
  PR["PR o push a<br/>refactor/base-v2, staging, main"] --> CI[".github/workflows/ci.yml"]:::nuevo
  CI --> CAL["job calidad"]:::nuevo
  CI --> COB["job cobertura"]:::nuevo
  CAL --> F["pnpm format:check"]
  CAL --> T["turbo run lint typecheck<br/>test build --affected"]
  COB --> C["turbo run test:coverage --affected"]
  T --> OK{"¿todo verde?"}
  F --> OK
  C --> OK
  OK -- sí --> M["Facu puede mergear"]
  OK -- no --> X["Se arregla en la misma rama"]
  classDef nuevo fill:#d1fae5,stroke:#059669,color:#064e3b
```

## 4. Flujo: qué pasa al abrir un PR

```mermaid
sequenceDiagram
  actor Facu
  participant GH as GitHub
  participant VM as Máquina virtual
  participant Turbo as Turborepo
  Facu->>GH: push a tarea/* con PR abierto
  GH->>VM: prende una máquina limpia por job
  VM->>VM: baja el repo con su historial
  VM->>VM: instala pnpm, Node y dependencias (con caché)
  VM->>Turbo: run ... --affected
  Turbo->>Turbo: compara con la base del PR
  Turbo-->>VM: corre solo los paquetes afectados
  VM-->>GH: código de salida (0 = bien, otro = mal)
  GH-->>Facu: ✔ o ✘ en el PR
```

## 5. Conceptos nuevos

- **CI** (integración continua): revisar cada cambio automáticamente, en una máquina que no es la tuya. Evita el "en mi compu anda".
- **Workflow** (archivo que dice qué correr y cuándo): `.github/workflows/ci.yml`.
- **Job** (grupo de pasos en una máquina propia): `calidad` y `cobertura` corren en paralelo, sin compartir archivos.
- **Action** (paso ya hecho por otro, reutilizable): `actions/checkout@v7` baja el repo.
- **Check** (el ✔ o ✘ de un job en el PR): se puede exigir para mergear.
- **`--affected`** (solo lo afectado): Turborepo compara tu rama con la base y corre los paquetes que cambiaron y los que dependen de ellos.
- **`globalDependencies`** (archivos que afectan a todos): si cambia `ci.yml` o el `package.json` de la raíz, se prueba todo. Sin esto, un PR que solo toca el CI corría **cero** tareas y daba verde sin probar nada.
- **Protección de rama** (reglas de GitHub sobre una rama): por ejemplo, "no se mergea en rojo".

## 6. Archivos para leer, en orden

1. `.github/workflows/ci.yml` — primero `on` (cuándo), después `jobs` (qué).
2. `turbo.json` — la línea `globalDependencies`.
3. `.github/pull_request_template.md` — el checklist ahora nombra los checks.

## 7. Decisiones tomadas

- **Dos jobs** (`calidad` y `cobertura`), como la tabla del ADR 0023. Los tests corren dos veces, pero se ve enseguida cuál de las dos cosas falló.
- **Historial completo** (`fetch-depth: 0`): con una copia parcial, Turborepo no puede comparar y corre todo.
- **Solo lectura** (`permissions: contents: read`): el CI no puede escribir en el repo.
- **pnpm sale de `packageManager`**; antes la versión estaba repetida en el workflow.
- **`integracion` y `e2e` no están todavía:** se agregan cuando existan las apps.
- **Cobertura hoy da 0 %:** todavía no hay código que medir. Los mínimos se activan con el primer motor.

## 8. Cómo probarlo

```bash
pnpm format:check
TURBO_SCM_BASE=origin/refactor/base-v2 pnpm turbo run lint typecheck test build --affected
```

En GitHub: abrí el PR y mirá la sección de checks, o la pestaña **Actions**.

## 9. Activar la protección de ramas (lo hace Facu)

Requiere ser administrador del repo. Hacelo después de que los checks hayan corrido una vez; si no, GitHub no los ofrece en la lista.

1. En el repo: **Settings → Rules → Rulesets → New ruleset → New branch ruleset**.
2. Nombre `ramas-v2`, estado **Active**.
3. En **Target branches**, agregá `refactor/base-v2` y `staging`.
4. Marcá **Restrict deletions**, **Block force pushes** y **Require a pull request before merging**, con **0** aprobaciones.
5. Marcá **Require status checks to pass** y agregá `calidad` y `cobertura`. Marcá también **Require branches to be up to date before merging** (la rama tiene que incluir lo último de la base): evita que dos PR verdes por separado rompan algo al juntarse.
6. **Create**.

- **Por qué 0 aprobaciones:** los PR salen con tu usuario y GitHub no deja aprobar un PR propio. Con 1 aprobación obligatoria no podrías mergear. Tu aprobación es hacer el merge vos. Por lo mismo, no marques *Require review from Code Owners*.
- **`main` queda afuera de este ruleset:** su CI es el viejo y no tiene estos checks, así que exigirlos trabaría todos sus PR. El ADR 0023 también pide protegerla; si querés, hacé otro ruleset con el check `test-and-build`.
- **`staging`** también tiene el CI viejo hasta que le llegue la V2: un PR que no traiga este `ci.yml` no va a poder cumplir los checks.

## 10. Autoevaluación

1. ¿Por qué hace falta el historial de git en el CI?
   <details><summary>Respuesta</summary>Porque <code>--affected</code> compara tu rama con la base; sin historial no hay con qué comparar y corre todo.</details>
2. ¿Qué pasaría si `ci.yml` no estuviera en `globalDependencies`?
   <details><summary>Respuesta</summary>Un PR que solo cambia el CI no afectaría a ningún paquete: cero tareas y verde sin haber probado nada.</details>
3. ¿Qué pasa si se renombra el job `calidad` con la protección activa?
   <details><summary>Respuesta</summary>GitHub sigue esperando un check llamado <code>calidad</code> que nunca llega, y el PR queda trabado hasta actualizar la regla.</details>

## 11. Para profundizar

- Turborepo en CI — https://turborepo.dev/docs/crafting-your-repository/constructing-ci
- Turborepo con GitHub Actions — https://turborepo.dev/docs/guides/ci-vendors/github-actions
