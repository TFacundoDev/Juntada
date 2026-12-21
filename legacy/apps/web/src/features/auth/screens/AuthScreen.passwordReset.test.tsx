import { describe, test, expect, vi, beforeEach, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import type { ReactElement } from "react";

// PASSWORD_RESET_ENABLED se lee al importar el módulo (import.meta.env), así que
// cada caso pisa la variable y recarga los módulos antes de importar la pantalla.
async function renderLoginWith(flag: "true" | undefined): Promise<void> {
  vi.resetModules();
  if (flag) vi.stubEnv("VITE_PASSWORD_RESET_ENABLED", flag);
  const { AuthProvider } = await import("../context/AuthContext");
  const { AuthScreen } = await import("./AuthScreen");
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => ({ ok: false, status: 401, json: async () => ({ error: "no_session" }) }) as Response),
  );
  render(
    (
      <AuthProvider>
        <AuthScreen />
      </AuthProvider>
    ) as ReactElement,
  );
  await screen.findByText("Ingresar");
}

describe("AuthScreen: recuperación de contraseña", () => {
  beforeEach(() => vi.unstubAllEnvs());
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  test("apagada por defecto: el login no muestra 'Olvidé mi contraseña'", async () => {
    await renderLoginWith(undefined);
    expect(screen.queryByText("Olvidé mi contraseña")).not.toBeInTheDocument();
  });

  test("con VITE_PASSWORD_RESET_ENABLED=true el link vuelve a aparecer", async () => {
    await renderLoginWith("true");
    expect(screen.getByText("Olvidé mi contraseña")).toBeInTheDocument();
  });
});
