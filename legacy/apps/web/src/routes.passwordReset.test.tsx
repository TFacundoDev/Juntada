import { describe, test, expect, vi, afterEach } from "vitest";

// Solo importa qué rutas existen, no qué renderizan: sin estos mocks cada
// loadRoutes() (resetModules + import) re-evaluaba el árbol entero de la app
// (App, páginas, juegos), varios segundos por test bajo carga. Los mocks
// sobreviven a vi.resetModules.
const Stub = () => null;
vi.mock("./App", () => ({ default: Stub }));
vi.mock("./RootLayout", () => ({ RootLayout: Stub }));
vi.mock("./features/multiplayer/JoinRedirect", () => ({ JoinRedirect: Stub }));
vi.mock("./components/shell/NotFoundScreen", () => ({ NotFoundScreen: Stub }));
vi.mock("./pages/picker/PickerPage", () => ({ PickerPage: Stub }));
vi.mock("./pages/picker/GameEntry", () => ({ GameEntry: Stub }));
vi.mock("./pages/game/LocalGamePage", () => ({ LocalGamePage: Stub }));
vi.mock("./pages/game/RoomPage", () => ({ RoomPage: Stub }));
vi.mock("./pages/game/GroupPage", () => ({ GroupPage: Stub }));
vi.mock("./features/auth/ResetPasswordPage", () => ({ ResetPasswordPage: Stub }));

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
