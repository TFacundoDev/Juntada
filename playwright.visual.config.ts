import { defineConfig } from "@playwright/test";

// Tests visuales de componentes sueltos (visual/): levantan solo el frontend
// de Vite y abren frontend/visual/harness.html, sin backend ni Postgres, así
// que corren en segundos (a diferencia de los E2E de e2e/).
//
// Las capturas de referencia se generaron en Linux: otro sistema operativo o
// versión de Chromium puede renderizar el texto con diferencias mínimas. Si
// pasa en tu máquina, regenerá con `pnpm test:visual:update` y revisá las
// imágenes antes de commitearlas. PW_CHROMIUM_PATH apunta a un Chromium
// instalado a mano cuando el que espera Playwright no está.
const PORT = 5199;

export default defineConfig({
  testDir: "./visual",
  snapshotPathTemplate: "{testDir}/{testFileName}-snapshots/{arg}{ext}",
  fullyParallel: true,
  reporter: [["list"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH, args: ["--no-sandbox"] } : {},
  },
  webServer: {
    command: `pnpm --filter @juntada/frontend exec vite --port ${PORT}`,
    url: `http://localhost:${PORT}/visual/harness.html`,
    reuseExistingServer: !process.env.CI,
    timeout: 60_000,
  },
});
