// ─── Tutifruti online: partida completa de una ronda hasta el podio final ───
// Cubre lo que flujo-tutifruti-online.spec.ts deja afuera: la última ronda,
// el voto de "Ver resultados finales" y el PodiumBoard dentro de la partida
// real (desktop y celular), con el anfitrión mostrando "Jugar de nuevo".

import { test, expect } from "@playwright/test";
import { newLoggedInPage } from "./fixtures";

const SHOTS = process.env.E2E_SHOTS_DIR;

test.describe("Tutifruti — podio final", () => {
  test("una ronda completa termina en el podio, en escritorio y en celular", async ({ browser }) => {
    test.setTimeout(120_000);
    const a = await newLoggedInPage(browser, "Ana");
    const b = await newLoggedInPage(browser, "Beto");

    try {
      await a.getByText("Tutifrutti", { exact: true }).first().click();
      await a.getByRole("button", { name: "Jugar" }).click();
      await a.getByText("Jugar online con amigos").click();
      await a.getByRole("button", { name: "Crear partida" }).click();
      await a.waitForURL(/\/room\/tutifruti\/\w+$/);
      const code = new URL(a.url()).pathname.split("/").pop();

      await a.getByRole("button", { name: "Categorías", exact: true }).click();
      await a
        .getByRole("button", { name: /Nombre/ })
        .first()
        .click();
      await a.getByRole("button", { name: "Reglas", exact: true }).click();
      await a.locator('input[type="range"]').first().fill("1");
      await expect(a.getByText("Rondas: 1")).toBeVisible();

      await b.goto(`/join/${code}?game=tutifruti`);
      await b
        .getByRole("button", { name: "Unirse →" })
        .click({ timeout: 5_000 })
        .catch(() => {});
      await b.waitForURL(new RegExp(`/room/tutifruti/${code}$`));
      // Beto juega desde un celular.
      await b.setViewportSize({ width: 390, height: 844 });

      const start = a.getByRole("button", { name: "Iniciar ronda" });
      await expect(start).toBeEnabled({ timeout: 10_000 });
      await start.click();
      await expect(a.getByText("La letra es", { exact: true })).toBeVisible({ timeout: 15_000 });
      // La letra sale sorteada: se lee de la pantalla para escribir una palabra válida (suma puntos).
      const intro = await a
        .getByText("La letra es", { exact: true })
        .locator("xpath=ancestor::*[self::section or self::div][2]")
        .innerText();
      const letter = intro.replace(/[\s\S]*La letra es\s*/, "").trim()[0] ?? "A";
      await a.getByRole("button", { name: "Confirmar y empezar" }).click();

      await expect(a.getByRole("textbox", { name: "Nombre", exact: true })).toBeVisible({ timeout: 10_000 });
      await expect(b.getByRole("textbox", { name: "Nombre", exact: true })).toBeVisible({ timeout: 10_000 });
      await a.getByRole("textbox", { name: "Nombre", exact: true }).fill(`${letter}ana`);
      await a.getByRole("button", { name: "¡BASTA!", exact: true }).click();

      await expect(b.getByText("Revisión", { exact: true })).toBeVisible({ timeout: 10_000 });
      await a.getByRole("button", { name: "Confirmar revisión" }).click();
      await b.getByRole("button", { name: "Confirmar revisión" }).click();

      // Última ronda: en vez de "Otra ronda", cada uno vota ver los resultados finales.
      await expect(a.getByRole("heading", { name: "Puntos de la ronda 1" })).toBeVisible({ timeout: 10_000 });
      await expect(a.getByRole("button", { name: "Otra ronda" })).toHaveCount(0);
      const verA = a.getByRole("button", { name: "Ver resultados finales" });
      const verB = b.getByRole("button", { name: "Ver resultados finales" });
      await expect(verA).toBeVisible({ timeout: 20_000 });
      await verA.click();
      await expect(a.getByText(/esperando a los demás \(1\/2\)/)).toBeVisible();
      await verB.click();

      // El podio, en las dos pantallas.
      for (const page of [a, b]) {
        await expect(page.getByRole("heading", { name: /Fin del juego/ })).toBeVisible({ timeout: 15_000 });
        await expect(page.getByText(/Ana_/).first()).toBeVisible();
        await expect(page.getByText(/Beto_/).first()).toBeVisible();
      }
      await expect(a.getByRole("button", { name: "Jugar de nuevo" })).toBeVisible();
      await expect(b.getByRole("button", { name: "Jugar de nuevo" })).toHaveCount(0);
      await expect(b.getByText("Esperando a que el anfitrión arranque una partida nueva.")).toBeVisible();

      // Sin scroll horizontal en ninguna de las dos pantallas.
      for (const page of [a, b]) {
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow).toBeLessThanOrEqual(0);
      }

      if (SHOTS) {
        await a.waitForTimeout(1500);
        await a.screenshot({ path: `${SHOTS}/podio-desktop.png` });
        await b.screenshot({ path: `${SHOTS}/podio-celular.png` });
      }
    } finally {
      await a.context().close();
      await b.context().close();
    }
  });
});
