import { describe, test, expect, vi, afterEach } from "vitest";

// Recorre el árbol de rutas buscando la de recuperación de contraseña.
type RouteNode = { id?: string; children?: RouteNode[] };
function hasRoute(nodes: RouteNode[], id: string): boolean {
  return nodes.some(node => node.id === id || (node.children ? hasRoute(node.children, id) : false));
}

async function loadRoutes(flag: "true" | undefined): Promise<RouteNode[]> {
  vi.resetModules();
  vi.unstubAllEnvs();
  if (flag) vi.stubEnv("VITE_PASSWORD_RESET_ENABLED", flag);
  const mod = (await import("./routes")) as { routes: RouteNode[] };
  return mod.routes;
}

describe("rutas: recuperación de contraseña", () => {
  afterEach(() => vi.unstubAllEnvs());

  test("apagada por defecto: /reset/:token no está registrada y cae en el NotFound", async () => {
    expect(hasRoute(await loadRoutes(undefined), "resetPassword")).toBe(false);
  });

  test("con VITE_PASSWORD_RESET_ENABLED=true la ruta vuelve a existir", async () => {
    expect(hasRoute(await loadRoutes("true"), "resetPassword")).toBe(true);
  });
});
