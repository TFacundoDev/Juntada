import { test as base, expect } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import { createGroup, joinGroup, openGroupGame, seedPlayerContext } from "./fixtures";

async function newPlayerPage(browser: Browser, name: string): Promise<Page> {
  const context = await browser.newContext();
  await seedPlayerContext(context, name);
  const page = await context.newPage();
  return page;
}

base("dos jugadores en Rayado Libre online recuperan la sesión tras desconexión mid-round via WebSocket", async ({ browser }) => {
  base.setTimeout(120_000);

  const ana = await newPlayerPage(browser, "Ana");
  const beto = await newPlayerPage(browser, "Beto");

  ana.on("console", msg => console.log("[ANA CONSOLE]", msg.type(), msg.text()));
  ana.on("websocket", ws => {
    console.log("[ANA WS URL]", ws.url());
    ws.on("framesent", frame => console.log("[ANA WS SENT]", frame.payload));
    ws.on("framereceived", frame => console.log("[ANA WS RECV]", frame.payload));
  });

  try {
    // 1. Ana abre la landing y navega a crear grupo
    const code = await createGroup(ana, "Grupo Ana");

    // 2. Beto se une al grupo
    await joinGroup(beto, code);

    await expect(ana.getByText("2 de 2 conectados")).toBeVisible({ timeout: 20_000 });
    await expect(beto.getByText("2 de 2 conectados")).toBeVisible({ timeout: 20_000 });

    // 3. Ana selecciona Rayado Libre e inicia la partida
    await openGroupGame(ana, [beto], /^Rayado/);
    await ana.getByText("Animales").click();
    await ana.getByRole("button", { name: "Iniciar ronda" }).click();

    // 4. Confirmar que ambos ven la partida activa
    await expect(ana.getByText(/Elegí una palabra|está eligiendo la palabra/)).toBeVisible({ timeout: 20_000 });
    await expect(beto.getByText(/Elegí una palabra|está eligiendo la palabra/)).toBeVisible({ timeout: 20_000 });

    // 5. Simular caída de red temporal en Beto vía su BrowserContext
    await beto.context().setOffline(true);
    await beto.waitForTimeout(2000);

    // 6. Restablecer la red de Beto
    await beto.context().setOffline(false);

    // 7. Verificar que Beto auto-recupera la sesión y vuelve a estar sincronizado
    await expect(beto.getByText(/Elegí una palabra|está eligiendo la palabra/)).toBeVisible({ timeout: 25_000 });
    // Ana, que nunca se cayó, sigue en la misma fase. No se busca el nombre del
    // otro: la pantalla de ronda solo lo muestra a quien adivina, y quién
    // dibuja es aleatorio.
    await expect(ana.getByText(/Elegí una palabra|está eligiendo la palabra/)).toBeVisible();
  } finally {
    await ana
      .context()
      .close()
      .catch(() => {});
    await beto
      .context()
      .close()
      .catch(() => {});
  }
});
