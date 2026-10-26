import { defineConfig } from "@playwright/test";

// Fixed, non-default ports so this never collides with a `pnpm dev` a
// developer already has open on 3001/5173 — `start` (not `dev`) for the
// backend deliberately, since `dev` loads a local .env if present and could
// pick up a REDIS_URL the E2E suite doesn't want (see persistence.ts: no
// REDIS_URL means pure in-memory state, which is exactly what isolated E2E
// runs need).
const BACKEND_PORT = 3011;

// E2E_EXTERNAL=1: run against servers that are already up (e.g. a `pnpm dev`
// with a real database, for specs that log in with real accounts — see
// rayado-chat-online.spec.ts) instead of starting this config's own pair.
// E2E_BASE_URL points at that frontend (default: Vite's usual 5173).
const EXTERNAL_SERVERS = !!process.env.E2E_EXTERNAL;

// El login es obligatorio, así que el backend de e2e necesita Postgres: cada
// spec registra sus propias cuentas (ver tests/e2e/fixtures.ts). Levantá uno local
// (ej. `docker run -e POSTGRES_PASSWORD=juntada -p 5432:5432 postgres:16`) o
// apuntá E2E_DATABASE_URL a otro; el default es el del job `e2e` de CI.
const DATABASE_URL = process.env.E2E_DATABASE_URL ?? "postgres://postgres:juntada@localhost:5432/juntada_e2e";

export default defineConfig({
  testDir: "./tests/e2e",
  // Specs share one backend/frontend pair started by webServer below, with
  // no state reset between files — running in series avoids two specs
  // colliding on a random room/group code by coincidence.
  fullyParallel: false,
  workers: 1,
  // Default (30s) is tight for specs that drive 2-3 real BrowserContexts
  // through actual WebSocket room flows (join, config, several rounds of
  // clue-giving, voting) — headless CI runners are slower/less parallel
  // than a local dev machine, so the same spec that finishes in ~15-20s
  // locally can blow past 30s in CI and fail on nothing but scheduling.
  // 60s wasn't enough either (still timing out on ubuntu-latest's shared
  // 2-vCPU runner), so this leaves real headroom instead of nudging it up
  // again one bump at a time.
  timeout: process.env.CI ? 90_000 : 30_000,
  // One retry only in CI: these specs are long real-socket flows on a
  // shared runner, so a genuine one-off scheduling hiccup shouldn't fail
  // the whole job — but a real regression still fails on the 2nd attempt.
  retries: process.env.CI ? 1 : 0,
  // "html" writes playwright-report/ (traces, screenshots per failed step) —
  // CI uploads that folder as an artifact on failure (see ci.yml); "list" is
  // just the same terminal output used when running locally. `open: "never"`
  // stops the html reporter from trying to launch a browser tab after a
  // local run.
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL: process.env.E2E_BASE_URL ?? "http://localhost:5173",
    trace: "on-first-retry",
  },
  webServer: EXTERNAL_SERVERS
    ? undefined
    : [
        {
          // Migra antes de arrancar: en una base vacía (CI) no hay tablas todavía.
          command: "pnpm --filter @juntada/server db:migrate && pnpm --filter @juntada/server start",
          url: `http://localhost:${BACKEND_PORT}/health`,
          env: {
            PORT: String(BACKEND_PORT),
            DATABASE_URL,
            JWT_ACCESS_SECRET: "e2e-access-secret",
            JWT_REFRESH_SECRET: "e2e-refresh-secret",
            // Cada spec registra 1-3 cuentas desde la misma IP; el default (10
            // cada 15 min) las dejaría en 429 a partir del quinto spec.
            AUTH_RATE_LIMIT_MAX: "1000",
            // Front (5173) y back (3011) son orígenes distintos. En desarrollo el
            // backend ya acepta cualquier origen (ver apps/server/src/ws/origin.ts),
            // pero se fija igual para correr con la misma política estricta que
            // producción con CORS_ORIGIN.
            CORS_ORIGIN: process.env.E2E_BASE_URL ?? "http://localhost:5173",
          },
          reuseExistingServer: !process.env.CI,
        },
        {
          command: "pnpm --filter @juntada/web dev",
          url: "http://localhost:5173",
          // Sin el gate de mantenimiento, como en staging: los juegos pausados
          // (ej. Ruleta) siguen cubiertos por los E2E.
          env: { VITE_BACKEND_PORT: String(BACKEND_PORT), VITE_DISABLE_MAINTENANCE_GATE: "true" },
          reuseExistingServer: !process.env.CI,
        },
      ],
});
