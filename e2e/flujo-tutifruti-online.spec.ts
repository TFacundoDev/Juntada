// ─── Tutifruti online: ronda completa con dos jugadores reales ─────────────
// Cubre el rediseño por fases (ver docs/tutifruti-plan.md). Fase 3: escribir,
// ¡Basta! deshabilitado hasta completar todas las categorías y el golpe de
// fin de escritura en las dos pantallas. Fase 4: votar, retirar un voto y
// confirmar. Fase 5: la tabla de posiciones y "Otra ronda".
//
// Necesita dos cuentas reales (el login es obligatorio y el e2e por defecto
// no tiene base de datos), así que corre contra servidores ya levantados y
// se saltea solo si faltan las credenciales — la corrida normal de CI no se
// entera. Con `pnpm dev` (backend + frontend) ya andando:
//
//   E2E_EXTERNAL=1 E2E_BASE_URL=http://localhost:5173 \
//   E2E_USER_A=usuario_a E2E_PASS_A=... E2E_USER_B=usuario_b E2E_PASS_B=... \
//   pnpm test:e2e e2e/flujo-tutifruti-online.spec.ts
//
// Cada corrida hace un login por cuenta: el backend limita los logins (10
// cada 15 minutos), así que no conviene repetirlo en loop.

import { test, expect } from "@playwright/test";
import type { Browser, Page } from "@playwright/test";
import { DEV_NOTICE_SEEN_KEY } from "./fixtures";

const accountA = { user: process.env.E2E_USER_A, pass: process.env.E2E_PASS_A };
const accountB = { user: process.env.E2E_USER_B, pass: process.env.E2E_PASS_B };
const hasAccounts = !!(accountA.user && accountA.pass && accountB.user && accountB.pass);

async function loggedInPage(browser: Browser, user: string, pass: string): Promise<Page> {
  const context = await browser.newContext();
  await context.addInitScript(key => {
    try {
      localStorage.setItem(key, "1");
    } catch {
      // best-effort, igual que seedPlayerContext
    }
  }, DEV_NOTICE_SEEN_KEY);
  const page = await context.newPage();
  await page.goto("/");
  await page.getByPlaceholder("ej. nacho_23 o tu@email.com").fill(user);
  await page.locator('input[type="password"]').fill(pass);
  await page.getByRole("button", { name: "Ingresar" }).click();
  // Esperar la home ya logueada: navegar antes de que llegue la cookie de sesión la pierde.
  await page.getByRole("button", { name: "Crear grupo" }).first().waitFor({ timeout: 15_000 });
  return page;
}

test.describe("Tutifruti — ronda online con dos jugadores", () => {
  test.skip(!hasAccounts, "Necesita E2E_USER_A/E2E_PASS_A/E2E_USER_B/E2E_PASS_B (cuentas reales) y E2E_EXTERNAL=1");

  test("escribir, ¡Basta! solo con todo completo, el golpe, votar, retirar un voto, confirmar y los resultados", async ({ browser }) => {
    test.setTimeout(120_000);
    const a = await loggedInPage(browser, accountA.user!, accountA.pass!);
    const b = await loggedInPage(browser, accountB.user!, accountB.pass!);

    try {
      // A crea la sala con dos categorías (modo ¡Basta!, el de por defecto).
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
      await a
        .getByRole("button", { name: /Apellido/ })
        .first()
        .click();

      // Mismo respaldo que los otros specs online: la unión automática por
      // link puede perder la carrera con el primer render.
      await b.goto(`/join/${code}?game=tutifruti`);
      await b
        .getByRole("button", { name: "Unirse →" })
        .click({ timeout: 5_000 })
        .catch(() => {});
      await b.waitForURL(new RegExp(`/room/tutifruti/${code}$`));

      const start = a.getByRole("button", { name: "Iniciar ronda" });
      await expect(start).toBeEnabled({ timeout: 10_000 });
      await start.click();

      // Sorteo: la ruleta gira y el anfitrión confirma la letra.
      await expect(a.getByText("La letra es", { exact: true })).toBeVisible({ timeout: 15_000 });
      await a.getByRole("button", { name: "Confirmar y empezar" }).click();

      // Después de la cuenta 3-2-1, los dos escriben.
      const fieldA = (name: string) => a.getByRole("textbox", { name, exact: true });
      const fieldB = (name: string) => b.getByRole("textbox", { name, exact: true });
      await expect(fieldA("Nombre")).toBeVisible({ timeout: 10_000 });
      await expect(fieldB("Nombre")).toBeVisible({ timeout: 10_000 });

      // ¡Basta! no se puede cantar hasta completar las dos categorías.
      await fieldB("Nombre").fill("Ana");
      await expect(b.getByRole("button", { name: "Completá las 2 para cantar ¡Basta!" })).toBeDisabled();

      await fieldA("Nombre").fill("Ana");
      await expect(a.getByRole("button", { name: "Completá las 2 para cantar ¡Basta!" })).toBeDisabled();
      await fieldA("Apellido").fill("Alvarez");
      const basta = a.getByRole("button", { name: "¡BASTA!", exact: true });
      await expect(basta).toBeEnabled();
      await basta.click();

      // El golpe en las dos pantallas a la vez, con quién lo cantó (dura 1,7 s:
      // se chequean las dos en paralelo y cada una en una sola expresión).
      await Promise.all([
        expect(a.getByRole("alert")).toContainText(/¡BASTA![\s\S]*Lo cantaste vos/, { timeout: 5_000 }),
        expect(b.getByRole("alert")).toContainText(/¡BASTA![\s\S]*Lo cantó /, { timeout: 5_000 }),
      ]);

      // Revisión (fase 4): votar, retirar el voto tocando el mismo y confirmar.
      await expect(b.getByText("Revisión", { exact: true })).toBeVisible({ timeout: 10_000 });
      const vale = b.getByRole("button", { name: "Vale: Alvarez", exact: true });
      await vale.click();
      await expect(vale).toHaveAttribute("aria-pressed", "true");
      await expect(a.getByRole("img", { name: /: vale$/ }).first()).toBeVisible();
      await vale.click();
      await expect(vale).toHaveAttribute("aria-pressed", "false");
      await expect(a.getByRole("img", { name: /: vale$/ })).toHaveCount(0);

      await a.getByRole("button", { name: "Confirmar revisión" }).click();
      await expect(a.getByRole("button", { name: "Confirmaste · esperando al resto" })).toBeDisabled();
      await b.getByRole("button", { name: "Confirmar revisión" }).click();

      // Resultados (fase 5): la tabla de posiciones y "Otra ronda" cuando termina la cuenta.
      await expect(a.getByRole("heading", { name: "Puntos de la ronda 1" })).toBeVisible({ timeout: 10_000 });
      await expect(b.getByRole("heading", { name: "Puntos de la ronda 1" })).toBeVisible({ timeout: 10_000 });
      await expect(a.getByRole("list", { name: "Tabla de posiciones" }).getByRole("listitem")).toHaveCount(2);
      const otra = a.getByRole("button", { name: "Otra ronda" });
      await expect(otra).toBeVisible({ timeout: 15_000 });
      await expect(b.getByRole("button", { name: "Otra ronda" })).toHaveCount(0);
      await otra.click();
      await expect(b.getByText("Sorteando letra…")).toBeVisible({ timeout: 10_000 });
    } finally {
      await a.context().close();
      await b.context().close();
    }
  });
});
