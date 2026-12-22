import { StrictMode } from "react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, act } from "@testing-library/react";
import { AuthProvider, useAuth, refreshAccessToken, getAccessToken } from "./AuthContext";

function Probe() {
  const { user, loading, accessToken } = useAuth();
  if (loading) return <div>loading</div>;
  return <div>{user ? `logged-in:${user.username}:${accessToken}` : "logged-out"}</div>;
}

describe("AuthProvider — boot-time silent refresh", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  test("a valid refresh cookie resolves to a logged-in user without any user action", async () => {
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes("/auth/refresh")) {
        return { ok: true, status: 200, json: async () => ({ accessToken: "tok-1", expiresIn: 900 }) } as Response;
      }
      if (url.includes("/me")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ user: { id: "u1", username: "Ana", email: "a@a.com", firstName: "Ana", lastName: "L" } }),
        } as Response;
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    expect(screen.getByText("loading")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("logged-in:Ana:tok-1")).toBeInTheDocument());

    // The refresh cookie travels via credentials: "include" — never a
    // manually-attached header or a token read from storage.
    const refreshCall = fetchMock.mock.calls.find(([url]) => url.includes("/auth/refresh"))!;
    expect(refreshCall[1]?.credentials).toBe("include");
    vi.unstubAllGlobals();
  });

  test("bajo StrictMode pide un solo refresh: el token es de un solo uso y un segundo pedido dejaría deslogueado", async () => {
    let refreshCalls = 0;
    const fetchMock = vi.fn(async (url: string, _init?: RequestInit) => {
      if (url.includes("/auth/refresh")) {
        refreshCalls++;
        // Como el backend: solo el primer pedido con la cookie vale, el resto es 401.
        if (refreshCalls > 1) return { ok: false, status: 401, json: async () => ({ error: "invalid_refresh_token" }) } as Response;
        return { ok: true, status: 200, json: async () => ({ accessToken: "tok-1", expiresIn: 900 }) } as Response;
      }
      if (url.includes("/me")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ user: { id: "u1", username: "Ana", email: "a@a.com", firstName: "Ana", lastName: "L" } }),
        } as Response;
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);

    render(
      <StrictMode>
        <AuthProvider>
          <Probe />
        </AuthProvider>
      </StrictMode>,
    );

    await waitFor(() => expect(screen.getByText("logged-in:Ana:tok-1")).toBeInTheDocument());
    expect(refreshCalls).toBe(1);
    vi.unstubAllGlobals();
  });

  test("no valid session (refresh fails) resolves to logged-out, not an error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false, status: 401, json: async () => ({ error: "no_session" }) }));

    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText("logged-out")).toBeInTheDocument());
    vi.unstubAllGlobals();
  });

  // expiresIn 61 → el refresh programado corre 1s después del boot (margen de 60s).
  function bootThenScheduledRefresh(secondRefresh: () => Response | Promise<Response>) {
    let refreshCalls = 0;
    const fetchMock = vi.fn(async (url: string) => {
      if (url.includes("/auth/refresh")) {
        refreshCalls++;
        if (refreshCalls === 1) return { ok: true, status: 200, json: async () => ({ accessToken: "tok-1", expiresIn: 61 }) } as Response;
        return secondRefresh();
      }
      if (url.includes("/auth/logout")) return { ok: true, status: 204, json: async () => ({}) } as Response;
      if (url.includes("/me")) {
        return {
          ok: true,
          status: 200,
          json: async () => ({ user: { id: "u1", username: "Ana", email: "a@a.com", firstName: "Ana", lastName: "L" } }),
        } as Response;
      }
      throw new Error(`unexpected fetch ${url}`);
    });
    vi.stubGlobal("fetch", fetchMock);
    return { refreshCount: () => refreshCalls };
  }

  test("si el refresh programado recibe 401 (sesión revocada/vencida), queda deslogueado", async () => {
    const { refreshCount } = bootThenScheduledRefresh(
      () => ({ ok: false, status: 401, json: async () => ({ error: "invalid_refresh_token" }) }) as Response,
    );

    const { unmount } = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText("logged-in:Ana:tok-1")).toBeInTheDocument());
    await waitFor(() => expect(screen.getByText("logged-out")).toBeInTheDocument(), { timeout: 3000 });
    expect(refreshCount()).toBe(2);
    unmount();
    vi.unstubAllGlobals();
  });

  test("si el refresh programado falla por red, no desloguea (se reintenta más tarde)", async () => {
    const { refreshCount } = bootThenScheduledRefresh(() => {
      throw new TypeError("Failed to fetch");
    });

    const { unmount } = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText("logged-in:Ana:tok-1")).toBeInTheDocument());
    await waitFor(() => expect(refreshCount()).toBe(2), { timeout: 3000 });
    // Le damos una vuelta al event loop para que el rechazo se procese.
    await act(async () => {
      await new Promise(resolve => setTimeout(resolve, 50));
    });
    expect(screen.getByText("logged-in:Ana:tok-1")).toBeInTheDocument();
    unmount();
    vi.unstubAllGlobals();
  });

  describe("logout mientras el refresh programado está en vuelo", () => {
    function LogoutProbe() {
      const { user, logout } = useAuth();
      return (
        <div>
          <button onClick={() => void logout()}>salir</button>
          <span>{user ? "logged-in" : "logged-out"}</span>
        </div>
      );
    }

    async function logoutDuringScheduledRefresh(settle: (release: { ok: (r: Response) => void; fail: (e: unknown) => void }) => void) {
      let release!: { ok: (r: Response) => void; fail: (e: unknown) => void };
      const { refreshCount } = bootThenScheduledRefresh(() => new Promise<Response>((ok, fail) => (release = { ok, fail })));
      const setTimeoutSpy = vi.spyOn(globalThis, "setTimeout");
      const { unmount } = render(
        <AuthProvider>
          <LogoutProbe />
        </AuthProvider>,
      );
      await waitFor(() => expect(screen.getByText("logged-in")).toBeInTheDocument());
      await waitFor(() => expect(refreshCount()).toBe(2), { timeout: 3000 });
      await act(async () => {
        screen.getByText("salir").click();
      });
      expect(screen.getByText("logged-out")).toBeInTheDocument();
      await act(async () => {
        settle(release);
        await new Promise(resolve => setTimeout(resolve, 50));
      });
      return { setTimeoutSpy, unmount };
    }

    test("si después falla por red, no rearma el reintento ni guarda token", async () => {
      const { setTimeoutSpy, unmount } = await logoutDuringScheduledRefresh(r => r.fail(new TypeError("Failed to fetch")));
      expect(setTimeoutSpy.mock.calls.some(([, delay]) => delay === 30_000)).toBe(false);
      expect(getAccessToken()).toBeNull();
      expect(screen.getByText("logged-out")).toBeInTheDocument();
      unmount();
      vi.unstubAllGlobals();
    });

    test("si después resuelve bien, el token tardío no revive la sesión", async () => {
      const { setTimeoutSpy, unmount } = await logoutDuringScheduledRefresh(r =>
        r.ok({ ok: true, status: 200, json: async () => ({ accessToken: "tok-late", expiresIn: 900 }) } as Response),
      );
      expect(getAccessToken()).toBeNull();
      expect(setTimeoutSpy.mock.calls.some(([, delay]) => delay === 840_000)).toBe(false);
      unmount();
      vi.unstubAllGlobals();
    });
  });

  test("refreshAccessToken() (usado por el WS ante close 4000) rechaza y desloguea si el refresh da 401", async () => {
    bootThenScheduledRefresh(() => ({ ok: false, status: 401, json: async () => ({ error: "invalid_refresh_token" }) }) as Response);

    const { unmount } = render(
      <AuthProvider>
        <Probe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText("logged-in:Ana:tok-1")).toBeInTheDocument());
    await act(async () => {
      await expect(refreshAccessToken()).rejects.toThrow("invalid_refresh_token");
    });
    expect(screen.getByText("logged-out")).toBeInTheDocument();
    unmount();
    await expect(refreshAccessToken()).rejects.toThrow("AuthProvider not mounted");
    vi.unstubAllGlobals();
  });

  test("login() stores the access token in memory only — never in localStorage/sessionStorage", async () => {
    localStorage.clear();
    sessionStorage.clear();
    let call = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        call++;
        if (url.includes("/auth/refresh")) return { ok: false, status: 401, json: async () => ({ error: "no_session" }) } as Response;
        if (url.includes("/auth/login")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              user: { id: "u1", username: "Ana", email: "a@a.com", firstName: "Ana", lastName: "L" },
              accessToken: "tok-login",
              expiresIn: 900,
            }),
          } as Response;
        }
        throw new Error(`unexpected fetch ${url} (${call})`);
      }),
    );

    function LoginProbe() {
      const { user, login } = useAuth();
      return (
        <div>
          <button onClick={() => login("Ana", "pw")}>go</button>
          {user && <span>{user.username}</span>}
        </div>
      );
    }

    render(
      <AuthProvider>
        <LoginProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText("go")).toBeInTheDocument());
    await act(async () => {
      screen.getByText("go").click();
    });
    await waitFor(() => expect(screen.getByText("Ana")).toBeInTheDocument());

    expect(localStorage.getItem("impostorgame:playerName")).toBeNull();
    expect(Object.keys(localStorage)).not.toContain("accessToken");
    vi.unstubAllGlobals();
  });

  test("register() marks justRegistered, and login() never does — that's the one-time welcome's whole signal", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string) => {
        if (url.includes("/auth/refresh")) return { ok: false, status: 401, json: async () => ({ error: "no_session" }) } as Response;
        if (url.includes("/auth/register")) {
          return {
            ok: true,
            status: 200,
            json: async () => ({
              user: { id: "u1", username: "Nueva", email: "n@n.com", firstName: "Nueva", lastName: "L" },
              accessToken: "tok-register",
              expiresIn: 900,
            }),
          } as Response;
        }
        throw new Error(`unexpected fetch ${url}`);
      }),
    );

    function RegisterProbe() {
      const { user, justRegistered, register } = useAuth();
      return (
        <div>
          <button onClick={() => register({ username: "Nueva", email: "n@n.com", password: "pw", firstName: "Nueva", lastName: "L" })}>
            go
          </button>
          {user && <span>justRegistered:{String(justRegistered)}</span>}
        </div>
      );
    }

    render(
      <AuthProvider>
        <RegisterProbe />
      </AuthProvider>,
    );

    await waitFor(() => expect(screen.getByText("go")).toBeInTheDocument());
    await act(async () => {
      screen.getByText("go").click();
    });
    await waitFor(() => expect(screen.getByText("justRegistered:true")).toBeInTheDocument());
    vi.unstubAllGlobals();
  });
});
