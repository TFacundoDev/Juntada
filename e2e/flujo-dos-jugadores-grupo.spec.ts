import { test as base, expect } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import { createGroup, joinGroup, seedPlayerContext } from "./fixtures";

// Two real BrowserContexts (not two tabs of the same context) so each
// "player" gets its own isolated localStorage/session — same as two
// different devices joining the same group. Can't go through the `test`
// fixture in fixtures.ts here since that seeds one name per context and
// this test needs two different names alive at once.
async function newPlayerPage(browser: Browser, name: string): Promise<Page> {
  const context = await browser.newContext();
  await seedPlayerContext(context, name);
  return context.newPage();
}

base("dos jugadores en contextos distintos se ven en el mismo grupo", async ({ browser }) => {
  const ana = await newPlayerPage(browser, "Ana");
  const beto = await newPlayerPage(browser, "Beto");

  try {
    const code = await createGroup(ana);
    await joinGroup(beto, code);

    await expect(ana.getByText("2 de 2 conectados")).toBeVisible();
    await expect(beto.getByText("2 de 2 conectados")).toBeVisible();
  } finally {
    await ana.context().close();
    await beto.context().close();
  }
});
