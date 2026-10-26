// ─── Registro e inicio de sesión por pantalla ───────────────────────────────
// El resto de los specs crea sus cuentas por la API para ir rápido (ver
// tests/e2e/fixtures.ts), así que nadie más recorre los formularios de verdad: acá
// se prueban tal cual los usa una persona — registrarse, quedar logueada
// aunque recargue, cerrar sesión, volver a entrar y ver los errores.

import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { BACKEND_URL, DEV_NOTICE_SEEN_KEY } from "./fixtures";

const PASSWORD = "E2e-pass-1234";

// Sin el fixture `context` de fixtures.ts: ese ya registra una cuenta, y acá
// hace falta arrancar sin sesión. Solo se saltea el aviso de "dev build".
test.beforeEach(async ({ context }) => {
  await context.addInitScript(key => {
    try {
      localStorage.setItem(key, "1");
    } catch {
      // best-effort, igual que seedPlayerContext
    }
  }, DEV_NOTICE_SEEN_KEY);
});

function newAccount() {
  const suffix = Math.random().toString(36).slice(2, 8);
  return { username: `reg_${suffix}`, email: `reg_${suffix}@e2e.test`, firstName: "Tobi", lastName: "Prueba" };
}

async function registerFromScreen(page: Page, account: ReturnType<typeof newAccount>): Promise<void> {
  await page.goto("/");
  await page.getByRole("button", { name: "Crear cuenta" }).first().click();
  await page.getByPlaceholder("ej. nacho_23").fill(account.username);
  await page.getByPlaceholder("ej. tu_email@ejemplo.com").fill(account.email);
  await page.getByPlaceholder("ej. Facundo").fill(account.firstName);
  await page.getByPlaceholder("ej. Gómez").fill(account.lastName);
  await page.getByPlaceholder("Mínimo 8 caracteres").fill(PASSWORD);
  await page.getByPlaceholder("Repetí tu contraseña").fill(PASSWORD);
  // El "Crear cuenta" de envío es el último: el primero es la pestaña de arriba.
  await page.getByRole("button", { name: "Crear cuenta" }).last().click();
}

async function logOut(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Tu perfil" }).click();
  await page.getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(page.getByPlaceholder("ej. nacho_23 o tu@email.com")).toBeVisible();
}

async function logIn(page: Page, identifier: string, password: string): Promise<void> {
  await page.getByPlaceholder("ej. nacho_23 o tu@email.com").fill(identifier);
  await page.locator('input[type="password"]').fill(password);
  await page.getByRole("button", { name: "Ingresar" }).click();
}

test("registrarse por pantalla muestra la bienvenida, entra a la home y la sesión sobrevive a recargar", async ({ page }) => {
  const account = newAccount();
  await registerFromScreen(page, account);

  await expect(page.getByText(`¡Bienvenido/a, ${account.username}!`)).toBeVisible();
  await page.getByRole("button", { name: "¡A jugar!" }).click();
  await expect(page.getByText(`Hola, ${account.username}`)).toBeVisible();

  // La cookie de refresh mantiene la sesión: recargar no vuelve a pedir el login
  // ni repite la bienvenida (regresión del refresh doble bajo StrictMode).
  await page.reload();
  await expect(page.getByText(`Hola, ${account.username}`)).toBeVisible();
  await expect(page.getByPlaceholder("ej. nacho_23 o tu@email.com")).toBeHidden();
  await expect(page.getByText(`¡Bienvenido/a, ${account.username}!`)).toBeHidden();
});

test("cerrar sesión y volver a entrar funciona con el usuario y también con el email", async ({ page }) => {
  const account = newAccount();
  await registerFromScreen(page, account);
  await page.getByRole("button", { name: "¡A jugar!" }).click();
  await expect(page.getByText(`Hola, ${account.username}`)).toBeVisible();

  await logOut(page);
  await logIn(page, account.username, PASSWORD);
  await expect(page.getByText(`Hola, ${account.username}`)).toBeVisible();

  await logOut(page);
  await logIn(page, account.email, PASSWORD);
  await expect(page.getByText(`Hola, ${account.username}`)).toBeVisible();
});

test("una contraseña incorrecta muestra el error y no deja entrar", async ({ page, request }) => {
  const account = newAccount();
  const res = await request.post(`${BACKEND_URL}/api/auth/register`, { data: { ...account, password: PASSWORD } });
  expect(res.status()).toBe(201);

  await page.goto("/");
  await logIn(page, account.username, "contraseña-equivocada");

  await expect(page.getByText("Usuario/email o contraseña incorrectos.")).toBeVisible();
  await expect(page.getByPlaceholder("ej. nacho_23 o tu@email.com")).toBeVisible();
});

test("registrarse con un usuario que ya existe avisa que está en uso", async ({ page, request }) => {
  const account = newAccount();
  const res = await request.post(`${BACKEND_URL}/api/auth/register`, { data: { ...account, password: PASSWORD } });
  expect(res.status()).toBe(201);

  // Mismo usuario, otro email: el conflicto es el nombre de usuario.
  await registerFromScreen(page, { ...account, email: `otro_${account.email}` });

  await expect(page.getByText("Ese nombre de usuario ya está en uso.")).toBeVisible();
});

// La recuperación de contraseña está apagada hasta implementarla en serio
// (PASSWORD_RESET_ENABLED / VITE_PASSWORD_RESET_ENABLED): ni el link, ni la
// ruta del mail, ni los endpoints públicos deben quedar accesibles.
test("la recuperación de contraseña está apagada: sin link, sin ruta y con la API en 503", async ({ page, request }) => {
  await page.goto("/");
  await expect(page.getByPlaceholder("ej. nacho_23 o tu@email.com")).toBeVisible();
  await expect(page.getByText("Olvidé mi contraseña")).toBeHidden();

  await page.goto("/reset/un-token-cualquiera");
  await expect(page.getByText("No encontramos esta página")).toBeVisible();

  for (const [path, data] of [
    ["/api/auth/password-reset/request", { email: "ghost@example.com" }],
    ["/api/auth/password-reset/complete", { token: "x", password: "E2e-pass-1234" }],
  ] as const) {
    const res = await request.post(`${BACKEND_URL}${path}`, { data });
    expect(res.status(), path).toBe(503);
  }
});
