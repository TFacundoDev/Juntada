// ─── Rayado Libre: chat de respuestas online (dos jugadores reales) ─────────
// Cubre el cierre de la fase 3 del rediseño: el indicador "escribiendo…" le
// llega al otro jugador, un intento "cerca" se marca SOLO para quien lo
// escribió (el otro lo ve como mensaje normal), y después el acierto.
//
// Cada jugador se registra con su propia cuenta (ver tests/e2e/fixtures.ts), así que
// corre en la corrida normal y en CI sin credenciales ni servidores aparte.

import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { newLoggedInPage } from "./fixtures";

const CLOSE_HINT = "¡Estás cerca! · solo lo ves vos";

// Un intento a una letra de distancia (o un prefijo de 4+ letras), que el
// servidor marca como "cerca": sin la última letra si la palabra es larga,
// si no, con la última letra cambiada.
function closeVariant(word: string): string {
  if (word.length > 4) return word.slice(0, -1);
  const last = word[word.length - 1].toLowerCase();
  return word.slice(0, -1) + (last === "x" ? "z" : "x");
}

// Quién dibuja es aleatorio. Puede además haber un duplicado viejo de un
// jugador en la sala (bug conocido de "doble sesión"): si el turno le toca a
// ese fantasma, ninguna de las dos páginas ve las cartas — se falla con un
// mensaje claro en vez de colgarse esperando.
async function findDrawer(a: Page, b: Page): Promise<{ drawer: Page; guesser: Page }> {
  const choosing = (p: Page) => p.getByText("Elegí una palabra. Los demás no la ven.");
  await expect(a.getByText(/Elegí una palabra|está eligiendo la palabra/)).toBeVisible({ timeout: 15_000 });
  await expect(b.getByText(/Elegí una palabra|está eligiendo la palabra/)).toBeVisible({ timeout: 15_000 });
  const [aDraws, bDraws] = [await choosing(a).isVisible(), await choosing(b).isVisible()];
  if (aDraws === bDraws) {
    throw new Error(
      aDraws
        ? "Las dos páginas ven las cartas de elegir palabra — ¿las dos cuentas son la misma?"
        : "Ninguna de las dos páginas dibuja: el turno es de otro jugador de la sala (¿una sesión duplicada vieja?). Borrá la sala y volvé a correr.",
    );
  }
  return aDraws ? { drawer: a, guesser: b } : { drawer: b, guesser: a };
}

test.describe("Rayado Libre — chat de respuestas online", () => {
  test("escribiendo…, intento 'cerca' visible solo para quien lo escribió, y acierto", async ({ browser }) => {
    test.setTimeout(90_000);
    const a = await newLoggedInPage(browser, "Ana");
    const b = await newLoggedInPage(browser, "Beto");

    try {
      await a.getByText("Rayado", { exact: true }).click();
      await a.getByRole("button", { name: "Jugar" }).click();
      await a.getByText("Jugar online con amigos").click();
      await a.getByRole("button", { name: "Crear partida" }).click();
      await a.waitForURL(/\/room\/rayado-libre\/\w+$/);
      // El cartel del código se muestra enmascarado ("•••••") hasta tocar el
      // ojo; la URL de la sala siempre lo tiene en claro.
      const code = new URL(a.url()).pathname.split("/").pop();
      expect(code).toMatch(/^[A-Z0-9]{4,8}$/);
      await a.getByText("Animales").click();

      // Mismo respaldo que flujo-rayado-libre-online.spec.ts: la unión
      // automática por link puede perder la carrera con el primer render.
      await b.goto(`/join/${code}?game=rayado-libre`);
      await b
        .getByRole("button", { name: "Unirse →" })
        .click({ timeout: 5_000 })
        .catch(() => {});
      await b.waitForURL(new RegExp(`/room/rayado-libre/${code}$`));

      const start = a.getByRole("button", { name: "Iniciar ronda" });
      await expect(start).toBeEnabled({ timeout: 10_000 });
      await start.click();

      const { drawer, guesser } = await findDrawer(a, b);
      await drawer.locator(".rl-word-card").first().click();
      const word = (await drawer.locator(".rl-board-word p").first().textContent())?.trim();
      expect(word, "quien dibuja debería ver su palabra").toBeTruthy();

      // 1) "escribiendo…": teclear (sin mandar) le llega al que dibuja.
      const input = guesser.getByRole("textbox", { name: "Tu respuesta" });
      await input.pressSequentially("mmm", { delay: 80 });
      await expect(drawer.getByText(/está escribiendo…/)).toBeVisible({ timeout: 5_000 });
      await input.fill("");

      // 2) "cerca": quien lo escribió ve la burbuja amarilla; el otro, un mensaje normal.
      const close = closeVariant(word!);
      await input.fill(close);
      await input.press("Enter");
      await expect(guesser.getByText(CLOSE_HINT)).toBeVisible({ timeout: 5_000 });
      await expect(drawer.getByText(close, { exact: true })).toBeVisible({ timeout: 5_000 });
      await expect(drawer.getByText(CLOSE_HINT)).toHaveCount(0);
      // Mandar el intento apaga el "escribiendo…" (a más tardar a los ~4 s).
      await expect(drawer.getByText(/está escribiendo…/)).toHaveCount(0, { timeout: 6_000 });

      // 3) Acierto: con un solo adivinador conectado, el turno termina enseguida.
      await input.fill(word!);
      await input.press("Enter");
      await expect(drawer.getByText("La palabra era")).toBeVisible({ timeout: 8_000 });
      await expect(guesser.getByText("La palabra era")).toBeVisible();
      // El recap de la revelación sigue marcando el "cerca" solo para su autor.
      await expect(guesser.getByText(CLOSE_HINT)).toBeVisible();
      await expect(drawer.getByText(CLOSE_HINT)).toHaveCount(0);
    } finally {
      await a.context().close();
      await b.context().close();
    }
  });
});
