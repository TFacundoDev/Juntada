// Tests visuales de los componentes de aviso (toast, banner de error y
// diálogos de confirmar/avisar). Comparan contra las capturas de
// visual/ui-avisos.spec.ts-snapshots/. Sirven para migrar estilos (ej. a
// Tailwind) sin cambiar cómo se ven: si una captura difiere, o fue un cambio
// a propósito (regenerar con `pnpm test:visual:update` y revisar el diff de
// las imágenes) o es una regresión.
import { test, expect } from "@playwright/test";

const CASES = ["confirm-exit", "confirm-back", "alert", "toast", "error-banner"];

test.use({ viewport: { width: 480, height: 640 }, reducedMotion: "reduce" });

for (const name of CASES) {
  test(`aviso: ${name}`, async ({ page }) => {
    await page.goto(`/visual/harness.html?c=${name}`);
    // Los diálogos y el toast salen por portal a <body>, no dentro de #root.
    await page.waitForFunction(() => document.body.innerText.trim().length > 0);
    await expect(page).toHaveScreenshot(`${name}.png`, { animations: "disabled", threshold: 0.05, maxDiffPixels: 30 });
  });
}
