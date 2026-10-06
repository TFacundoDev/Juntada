// ─── Tutifruti online: desempate por el primer puesto, con un espectador ────
// Tres jugadores, una sola ronda: Ana y Beto escriben la misma palabra (mismo
// puntaje, empatan arriba) y Caro no escribe nada. Se juega una ronda extra
// solo entre Ana y Beto mientras Caro mira, y el podio nombra al ganador.

import { test, expect, type Browser, type Page } from "@playwright/test";
import { newLoggedInPage } from "./fixtures";

const SHOTS = process.env.E2E_SHOTS_DIR;

// La letra se sortea: se lee de la pantalla para escribir una palabra válida.
async function drawnLetter(page: Page): Promise<string> {
  const text = await page.getByText("La letra es", { exact: true }).locator("xpath=ancestor::*[self::section or self::div][2]").innerText();
  return text.replace(/[\s\S]*La letra es\s*/, "").trim()[0] ?? "A";
}

// Ana crea la sala (una categoría, una ronda) y se suman Beto y Caro; Caro juega desde un celular.
async function threePlayerGame(browser: Browser) {
  const a = await newLoggedInPage(browser, "Ana");
  const b = await newLoggedInPage(browser, "Beto");
  const c = await newLoggedInPage(browser, "Caro");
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
  for (const page of [b, c]) {
    await page.goto(`/join/${code}?game=tutifruti`);
    await page
      .getByRole("button", { name: "Unirse →" })
      .click({ timeout: 5_000 })
      .catch(() => {});
    await page.waitForURL(new RegExp(`/room/tutifruti/${code}$`));
  }
  await c.setViewportSize({ width: 390, height: 844 });
  const start = a.getByRole("button", { name: "Iniciar ronda" });
  await expect(start).toBeEnabled({ timeout: 10_000 });
  await start.click();
  return { a, b, c };
}

// La única ronda común: `writers` escriben la misma palabra válida (empatan), el resto nada.
async function playTiedRegularRound(all: Page[], host: Page, writers: Page[]) {
  await expect(host.getByText("La letra es", { exact: true })).toBeVisible({ timeout: 15_000 });
  const letter = await drawnLetter(host);
  await host.getByRole("button", { name: "Confirmar y empezar" }).click();
  for (const page of all) {
    await expect(page.getByRole("textbox", { name: "Nombre", exact: true })).toBeVisible({ timeout: 10_000 });
  }
  for (const page of writers) await page.getByRole("textbox", { name: "Nombre", exact: true }).fill(`${letter}ana`);
  await writers[0].getByRole("button", { name: "¡BASTA!", exact: true }).click();
  for (const page of all) {
    await expect(page.getByRole("button", { name: "Confirmar revisión" })).toBeVisible({ timeout: 10_000 });
    await page.getByRole("button", { name: "Confirmar revisión" }).click();
  }
  await expect(host.getByText("Empate en el primer puesto: se juega un desempate.")).toBeVisible({ timeout: 10_000 });
  for (const page of all) {
    await page.getByRole("button", { name: "Ver resultados finales" }).click({ timeout: 20_000 });
  }
  for (const page of all) {
    await expect(page.getByText("¡Empate en el primer puesto!")).toBeVisible({ timeout: 10_000 });
  }
}

test.describe("Tutifruti — desempate", () => {
  test("los empatados juegan una ronda extra, el tercero mira y el podio nombra al ganador", async ({ browser }) => {
    test.setTimeout(150_000);
    const { a, b, c } = await threePlayerGame(browser);

    try {
      // Ana y Beto escriben lo mismo y empatan arriba; Caro no escribe nada.
      await playTiedRegularRound([a, b, c], a, [a, b]);
      for (const page of [a, b, c]) {
        await expect(page.getByText(/Desempatan Ana_\w+ y Beto_\w+/)).toBeVisible();
      }

      // Ana (anfitriona) confirma la letra; Caro solo mira.
      await expect(a.getByText("La letra es", { exact: true })).toBeVisible({ timeout: 15_000 });
      const tiebreakLetter = await drawnLetter(a);
      await a.getByRole("button", { name: "Confirmar y empezar" }).click();
      await expect(c.getByText(/Estás mirando el desempate · están escribiendo/)).toBeVisible({ timeout: 15_000 });
      await expect(c.getByRole("textbox")).toHaveCount(0);
      await expect(a.getByRole("textbox", { name: "Nombre", exact: true })).toBeVisible({ timeout: 10_000 });
      await expect(b.getByRole("textbox", { name: "Nombre", exact: true })).toBeVisible({ timeout: 10_000 });

      // Solo Ana escribe una palabra válida: gana el desempate.
      await a.getByRole("textbox", { name: "Nombre", exact: true }).fill(`${tiebreakLetter}ana`);
      await a.getByRole("button", { name: "¡BASTA!", exact: true }).click();

      await expect(c.getByText(/Estás mirando el desempate · revisando las respuestas/)).toBeVisible({ timeout: 10_000 });
      await expect(c.getByRole("button", { name: "Confirmar revisión" })).toHaveCount(0);
      for (const page of [a, b]) {
        await page.getByRole("button", { name: "Confirmar revisión" }).click();
      }

      for (const page of [a, b, c]) {
        await expect(page.getByRole("heading", { name: "Puntos del desempate" })).toBeVisible({ timeout: 10_000 });
      }
      for (const page of [a, b, c]) {
        await page.getByRole("button", { name: "Ver resultados finales" }).click({ timeout: 20_000 });
      }

      // Podio: Ana, ganadora del desempate, primera entre las empatadas.
      for (const page of [a, b, c]) {
        await expect(page.getByRole("heading", { name: /Fin del juego/ })).toBeVisible({ timeout: 15_000 });
        await expect(page.getByText("Ganó el desempate")).toBeVisible();
      }
      const ana = a.getByText(/^Ana_\w+/).first();
      // El nombre va en un <span> dentro del <p>: se sube hasta la columna del podio.
      await expect(ana.locator("xpath=ancestor::p[1]/..").getByText("1", { exact: true })).toBeVisible();

      if (SHOTS) {
        await a.waitForTimeout(1500);
        await a.screenshot({ path: `${SHOTS}/desempate-podio.png` });
        await c.screenshot({ path: `${SHOTS}/desempate-podio-celular.png` });
      }
    } finally {
      await a.context().close();
      await b.context().close();
      await c.context().close();
    }
  });

  test("si el anfitrión no empató, uno de los empatados confirma la letra", async ({ browser }) => {
    test.setTimeout(150_000);
    const { a, b, c } = await threePlayerGame(browser);
    try {
      // Beto y Caro empatan; Ana (anfitriona) no escribe nada y queda mirando.
      await playTiedRegularRound([a, b, c], a, [b, c]);
      await expect(a.getByText(/Desempatan Beto_\w+ y Caro_\w+/)).toBeVisible();

      // Beto (empatado) tiene el control de la letra; la anfitriona también, por las dudas.
      await expect(b.getByRole("button", { name: "Confirmar y empezar" })).toBeVisible({ timeout: 15_000 });
      await expect(a.getByRole("button", { name: "Confirmar y empezar" })).toBeVisible();
      await b.getByRole("button", { name: "Confirmar y empezar" }).click();

      await expect(a.getByText(/Estás mirando el desempate · están escribiendo/)).toBeVisible({ timeout: 15_000 });
      await expect(b.getByRole("textbox", { name: "Nombre", exact: true })).toBeVisible({ timeout: 10_000 });
      await expect(c.getByRole("textbox", { name: "Nombre", exact: true })).toBeVisible({ timeout: 10_000 });
    } finally {
      await a.context().close();
      await b.context().close();
      await c.context().close();
    }
  });
});
