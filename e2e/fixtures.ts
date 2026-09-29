import { test as base, expect } from "@playwright/test";
import type { Browser, BrowserContext, Page } from "@playwright/test";

// Same key as App.tsx's showDevNotice — a first-run "dev build" modal
// unrelated to anything these tests exercise, but it blocks every click
// underneath it until dismissed, so it's seeded away just like the player
// name.
export const DEV_NOTICE_SEEN_KEY = "impostorgame:devNoticeSeen";

// Puerto del backend contra el que corren los specs: el del webServer propio
// de playwright.config.ts (3011) o, con E2E_EXTERNAL=1, el de un `pnpm dev` (3001).
const BACKEND_PORT = process.env.E2E_BACKEND_PORT ?? (process.env.E2E_EXTERNAL ? "3001" : "3011");
export const BACKEND_URL = `http://localhost:${BACKEND_PORT}`;

// Contraseña de las cuentas de prueba: cumple el mínimo del backend (8 chars).
const E2E_PASSWORD = "E2e-pass-1234";

// Registra una cuenta nueva y deja la sesión en el contexto (la cookie de
// refresh queda en su jar, así que la app entra logueada al hacer goto("/")).
// El login es obligatorio y el nombre que se ve en juego es el `username` de
// la cuenta, que es único: por eso lleva un sufijo aleatorio — los specs
// buscan "Ana" por subcadena, así que "Ana_k3f9" sigue coincidiendo.
const usernames = new WeakMap<BrowserContext, string>();

// Nombre real (con sufijo) con el que se registró el jugador de esta página,
// para specs que comparan textos exactos como "Ana_k3f9 le dispara a ...".
export function usernameOf(page: Page): string {
  const username = usernames.get(page.context());
  if (!username) throw new Error("Esta página no viene de seedPlayerContext/registerAndLogin");
  return username;
}

export async function registerAndLogin(context: BrowserContext, playerName: string): Promise<string> {
  const suffix = Math.random().toString(36).slice(2, 6);
  const username = `${playerName.replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 14)}_${suffix}`;
  const res = await context.request.post(`${BACKEND_URL}/api/auth/register`, {
    data: {
      username,
      email: `${username.toLowerCase()}@e2e.test`,
      firstName: playerName,
      lastName: "E2E",
      password: E2E_PASSWORD,
    },
  });
  if (res.status() !== 201) {
    // 429 = límite de auth: el backend de e2e necesita AUTH_RATE_LIMIT_MAX alto (ver playwright.config.ts).
    throw new Error(`No se pudo registrar a ${username} (HTTP ${res.status()}): ${await res.text()}`);
  }
  usernames.set(context, username);
  return username;
}

// Prepara un contexto nuevo: se saltea el aviso de "dev build" (un modal que
// tapa todos los clics) y entra logueado con una cuenta propia. Lo usan el
// fixture `context` de abajo (specs de un jugador) y los tests que necesitan
// más de un BrowserContext a la vez (ver flujo-dos-jugadores-grupo.spec.ts),
// que no pueden ir por fixture porque cada contexto lleva otro nombre.
export async function seedPlayerContext(context: BrowserContext, playerName: string): Promise<void> {
  await context.addInitScript(
    ([noticeKey]) => {
      try {
        localStorage.setItem(noticeKey, "1");
      } catch {
        // localStorage unavailable (e.g. disabled by the browser) — seeding is best-effort
      }
    },
    [DEV_NOTICE_SEEN_KEY] as [string],
  );
  await registerAndLogin(context, playerName);
}

// Contexto nuevo con su propia cuenta, ya en la home logueada. Esperar la home
// antes de seguir importa: navegar antes de que la app tome la cookie de sesión la pierde.
export async function newLoggedInPage(browser: Browser, playerName: string): Promise<Page> {
  const context = await browser.newContext();
  await seedPlayerContext(context, playerName);
  const page = await context.newPage();
  await page.goto("/");
  await page.getByRole("button", { name: "Crear grupo" }).first().waitFor({ timeout: 15_000 });
  return page;
}

// Crea un grupo desde la home y devuelve su código. El botón de envío del
// panel queda deshabilitado hasta que hay nombre, y el "Crear grupo" de la
// barra de arriba queda tapado por el panel: el de envío es el último del DOM
// (por rol, no por clase CSS: las clases jt-* cambian con cada migración a Tailwind).
export async function createGroup(page: Page, groupName = "Grupo E2E"): Promise<string> {
  await page.goto("/");
  await page.getByRole("button", { name: "Crear grupo" }).first().click();
  await expect(page).toHaveURL(/\/group$/, { timeout: 15_000 });
  await page.getByPlaceholder("Ej: Los pibes").fill(groupName);
  await page.getByRole("button", { name: "Crear grupo" }).last().click();
  await expect(page).toHaveURL(/\/group\/\w+$/, { timeout: 30_000 });
  // El código sale de la URL: en pantalla se muestra enmascarado (•••••).
  const code = new URL(page.url()).pathname.split("/").pop() ?? "";
  expect(code).toMatch(/^[A-Z0-9]{4,8}$/);
  return code;
}

// Se une a un grupo existente por código desde la home.
export async function joinGroup(page: Page, code: string): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: "Unirme" }).first().click();
  await page.getByPlaceholder("XXXXX").fill(code);
  await page.getByRole("button", { name: "Unirme →" }).click();
  await expect(page).toHaveURL(new RegExp(`/group/${code}$`), { timeout: 30_000 });
}

// Abre una partida de `gameName` en el grupo y mete a los invitados. La
// anfitriona elige el juego, toca "Jugar" en la vista previa (eso crea la
// partida con solo ella adentro) y cada invitado se suma con "Unirse" desde
// "Partidas abiertas". Recién ahí el "Iniciar ronda" del lobby se habilita.
export async function openGroupGame(host: Page, guests: Page[], gameName: RegExp | string): Promise<void> {
  await host.getByRole("button", { name: gameName }).click();
  await host.getByRole("button", { name: "Jugar" }).click();
  for (const guest of guests) {
    await guest.getByRole("button", { name: "Unirse", exact: true }).click();
  }
}

export const test = base.extend<{ playerName: string }>({
  playerName: ["Ana", { option: true }],
  context: async ({ context, playerName }, use) => {
    await seedPlayerContext(context, playerName);
    await use(context);
  },
});

export { expect };
