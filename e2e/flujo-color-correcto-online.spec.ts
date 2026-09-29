// ─── Color Correcto online: ronda completa con dos jugadores reales ─────────
// Cubre el rediseño por fases (ver docs/color-correcto-plan.md). Fase 2: la
// intro de ronda, mostrar el color, adivinar con el ✓ del rival en vivo y
// llegar al resultado. Fase 3: la revelación y cambiar el visor al otro jugador.
//
// Cada jugador se registra con su propia cuenta (ver e2e/fixtures.ts), así que
// corre en la corrida normal y en CI sin credenciales ni servidores aparte.

import { test, expect } from "@playwright/test";
import { newLoggedInPage } from "./fixtures";

test.describe("Color Correcto — ronda online con dos jugadores", () => {
  test("intro, mostrar, adivinar con el ✓ del rival, el resultado y el visor", async ({ browser }) => {
    test.setTimeout(120_000);
    const a = await newLoggedInPage(browser, "Ana");
    const b = await newLoggedInPage(browser, "Beto");

    try {
      await a.getByText("Color Correcto", { exact: true }).first().click();
      await a.getByRole("button", { name: "Jugar" }).click();
      await a.getByText("Jugar online con amigos").click();
      await a.getByRole("button", { name: "Crear partida" }).click();
      await a.waitForURL(/\/room\/color-correcto\/\w+$/);
      const code = new URL(a.url()).pathname.split("/").pop();

      // Mismo respaldo que los otros specs online: la unión automática por
      // link puede perder la carrera con el primer render.
      await b.goto(`/join/${code}?game=color-correcto`);
      await b
        .getByRole("button", { name: "Unirse →" })
        .click({ timeout: 5_000 })
        .catch(() => {});
      await b.waitForURL(new RegExp(`/room/color-correcto/${code}$`));

      const start = a.getByRole("button", { name: "Iniciar ronda" });
      await expect(start).toBeEnabled({ timeout: 10_000 });
      await start.click();

      // Intro sincronizada y después el color a memorizar, en las dos pantallas.
      await expect(a.getByRole("heading", { name: "Ronda 1" })).toBeVisible({ timeout: 5_000 });
      await expect(b.getByRole("heading", { name: "Ronda 1" })).toBeVisible({ timeout: 5_000 });
      await expect(a.getByRole("heading", { name: "Memorizalo" })).toBeVisible({ timeout: 5_000 });
      await expect(b.getByRole("heading", { name: "Memorizalo" })).toBeVisible({ timeout: 5_000 });

      // Se esconde y los dos eligen.
      const confirmA = a.getByRole("button", { name: "Es este" });
      const confirmB = b.getByRole("button", { name: "Es este" });
      await expect(confirmA).toBeVisible({ timeout: 10_000 });
      await expect(confirmB).toBeVisible({ timeout: 10_000 });

      const rivalsOfB = b.getByRole("list", { name: "Quién ya eligió" });
      await expect(rivalsOfB.getByText(/Ana/)).toBeVisible();
      await expect(rivalsOfB.getByLabel("ya eligió")).toHaveCount(0);

      await a.getByRole("slider", { name: /Tono/ }).fill("200");
      await confirmA.click();
      await expect(a.getByRole("button", { name: "Listo · esperando al resto" })).toBeDisabled();

      // B ve el ✓ de Ana apenas confirma, sin ver su color.
      await expect(rivalsOfB.getByLabel("ya eligió")).toHaveCount(1);

      await confirmB.click();

      // Los dos llegan al resultado; al terminar la revelación aparece el visor,
      // que arranca en el color propio.
      const viewerA = a.getByRole("radiogroup", { name: "Ver la comparación de cada jugador" });
      await expect(viewerA).toBeVisible({ timeout: 20_000 });
      await expect(b.getByRole("radiogroup", { name: "Ver la comparación de cada jugador" })).toBeVisible({ timeout: 20_000 });
      await expect(viewerA.getByRole("radio", { name: /^Vos: / })).toHaveAttribute("aria-checked", "true");
      await expect(a.getByRole("button", { name: "Siguiente ronda" })).toBeVisible();
      await expect(b.getByText("Esperando que el anfitrión inicie otra ronda")).toBeVisible();

      // Ana cambia el visor al color de Beto.
      await viewerA.getByRole("radio", { name: /^Beto/ }).click();
      await expect(a.getByText(/^Estás viendo el color de Beto/)).toBeVisible();
      await expect(viewerA.getByRole("radio", { name: /^Beto/ })).toHaveAttribute("aria-checked", "true");
      await expect(a.getByRole("button", { name: /^Ver la comparación de Beto/ })).toHaveAttribute("aria-pressed", "true");
    } finally {
      await a.context().close();
      await b.context().close();
    }
  });
});
