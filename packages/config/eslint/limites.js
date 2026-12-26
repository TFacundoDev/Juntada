// Límites entre packages y entre features de la web.
// Fuente de verdad: docs/arquitectura/estructura.md (tabla "Reglas de
// dependencia") y ADR 0021 (features). Lo que no está permitido acá, está
// prohibido: la regla arranca en "disallow".

/** Qué es cada carpeta del monorepo. El orden importa: lo más específico primero. */
export const elementos = [
  { type: "web-feature", pattern: "apps/web/src/features/*", capture: ["feature"] },
  { type: "web", pattern: "apps/web" },
  { type: "api", pattern: "apps/api" },
  { type: "realtime", pattern: "apps/realtime" },
  { type: "engine", pattern: "packages/engines/*", capture: ["juego"] },
  { type: "game", pattern: "packages/games/*", capture: ["juego"] },
  { type: "protocol", pattern: "packages/protocol" },
  { type: "game-kit", pattern: "packages/game-kit" },
  { type: "ui", pattern: "packages/ui" },
  { type: "config", pattern: "packages/config" },
];

const a = (...types) => ({ to: { element: { types } } });

/** Quién puede importar de quién. */
export const politicas = [
  // Cualquiera puede usar la config compartida (eslint.config.js, vitest.config.js…).
  { allow: a("config") },
  // engines/<juego>: solo protocol. Nada más (ni otro motor).
  // Nota: "solo tipos" todavía no se fuerza con lint; se revisa en code review.
  { from: { element: { type: "engine" } }, allow: a("protocol") },
  // games/<juego>: su propio motor, protocol, game-kit y ui. Nunca otro juego.
  {
    from: { element: { type: "game" } },
    allow: [
      a("protocol", "game-kit", "ui"),
      {
        to: {
          element: { type: "engine", captured: { juego: "{{ from.element.captured.juego }}" } },
        },
      },
    ],
  },
  { from: { element: { type: "game-kit" } }, allow: a("protocol", "ui") },
  // apps/web: juegos (import diferido, se revisa en code review), game-kit, ui, protocol.
  {
    from: { element: { types: ["web", "web-feature"] } },
    allow: a("web", "game", "game-kit", "ui", "protocol"),
  },
  // Una feature puede usar todo lo suyo…
  {
    from: { element: { type: "web-feature" } },
    allow: {
      to: {
        element: {
          type: "web-feature",
          captured: { feature: "{{ from.element.captured.feature }}" },
        },
      },
    },
  },
  // …y de otra feature, solo su index.ts (su API pública).
  {
    from: { element: { types: ["web", "web-feature"] } },
    allow: {
      to: { element: { type: "web-feature", fileInternalPath: ["index.ts", "index.tsx"] } },
    },
  },
  { from: { element: { type: "realtime" } }, allow: a("realtime", "engine", "protocol") },
  { from: { element: { type: "api" } }, allow: a("api", "protocol") },
  // Dentro de un mismo package, todo vale (salvo los casos de arriba).
  ...["engine", "game", "protocol", "game-kit", "ui", "config"].map((type) => ({
    from: { element: { type } },
    allow: {
      to: {
        element: {
          type,
          path: "{{ from.element.path }}",
        },
      },
    },
  })),
];
