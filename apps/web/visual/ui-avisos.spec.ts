// Tests visuales de los avisos y diálogos (toast, banner de error, diálogos
// de confirmar/avisar, de QR y de compartir enlace). Comparan contra las capturas de
// apps/web/visual/ui-avisos.spec.ts-snapshots/. Sirven para migrar estilos (ej. a
// Tailwind) sin cambiar cómo se ven: si una captura difiere, o fue un cambio
// a propósito (regenerar con `pnpm test:visual:update` y revisar el diff de
// las imágenes) o es una regresión.
import { test, expect } from "@playwright/test";

const CASES = [
  "confirm-exit",
  "confirm-back",
  "alert",
  "toast",
  "error-banner",
  "frame-blur",
  "qr-dialog",
  "qr-dialog-readonly",
  "qr-dialog-native",
  "share-link",
  "share-link-native",
  "qr-scan",
  "qr-scan-error",
  "game-rules",
  "game-detail",
  "game-detail-maintenance",
  "game-detail-soon",
  "welcome",
  "app-update",
  "game-load-error",
  "mode-picker",
  "room-entry-modal",
  "group-entry-modal",
  "reveal-countdown",
  "team-config",
];

test.use({ reducedMotion: "reduce" });

// Celular (referencia original) y escritorio: un layout que se ve bien en uno
// puede dejar franjas vacías o desbordar en el otro.
const VIEWPORTS = [
  { suffix: "", size: { width: 480, height: 640 } },
  { suffix: "-desktop", size: { width: 1280, height: 800 } },
];

for (const { suffix, size } of VIEWPORTS) {
  for (const name of CASES) {
    test(`aviso: ${name}${suffix}`, async ({ page }) => {
      await page.setViewportSize(size);
      await page.goto(`/visual/harness.html?c=${name}`);
      // Los diálogos y el toast salen por portal a <body>, no dentro de #root.
      await page.waitForFunction(() => document.body.innerText.trim().length > 0);
      await expect(page).toHaveScreenshot(`${name}${suffix}.png`, { animations: "disabled", threshold: 0.05, maxDiffPixels: 30 });
    });
  }
}
