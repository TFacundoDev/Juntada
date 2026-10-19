import { useEffect, useState } from "react";
import { afterAll, beforeAll, describe, test, expect, vi } from "vitest";
import { render, waitFor, act } from "@testing-library/react";
import { createMemoryRouter, RouterProvider } from "react-router-dom";
import { useUrlSync } from "../useUrlSync";

// Sin mockear useNavigate (a diferencia de useUrlSync.test.tsx): acá importa
// que la navegación propia del hook llegue de verdad a destino.
let enterLocal: () => void = () => {};

// router.navigate() de un data router arma un `new Request(url, { signal })`
// con el AbortSignal de jsdom; el undici de Node 24+ (no el de Node 22, que
// usa CI) exige una instancia de su propio AbortSignal y rechaza la
// navegación, así que nunca llegaba a /game/impostor/local. Es un choque de
// realms del entorno de test (en el navegador ambos son el mismo), no del
// hook: se descarta el signal, que acá nadie aborta.
beforeAll(() => {
  const NativeRequest = globalThis.Request;
  vi.stubGlobal(
    "Request",
    class extends NativeRequest {
      constructor(input: RequestInfo | URL, init?: RequestInit) {
        super(input, init && { ...init, signal: undefined });
      }
    },
  );
});
afterAll(() => vi.unstubAllGlobals());

function Harness({ goBack }: { goBack: () => void }) {
  const [mode, setMode] = useState<"local" | null>(null);
  useEffect(() => {
    enterLocal = () => setMode("local");
  }, []);
  useUrlSync("impostor", mode, false, null, null, mode === "local", goBack);
  return null;
}

describe("useUrlSync: navegación propia vs. atrás real", () => {
  // Regresión: tras entrar a /game/impostor/local el hook navega solo hacia
  // ese path y dejaba selfNavTargetRef marcado; un "atrás" real del navegador
  // aterriza en una entrada con ese mismo path, se leía como navegación propia
  // y el blocker la dejaba pasar sin llamar a goBack (sin confirmación).
  test("un atrás real tras entrar al modo local llama a goBack y no deja pasar la navegación", async () => {
    const goBack = vi.fn();
    const router = createMemoryRouter([{ path: "*", element: <Harness goBack={goBack} /> }], {
      initialEntries: ["/game/impostor"],
    });
    render(<RouterProvider router={router} />);

    act(() => enterLocal());
    await waitFor(() => expect(router.state.location.pathname).toBe("/game/impostor/local"));
    // El checkpoint (push) que apila el hook al pasar a midRound.
    await waitFor(() => expect(router.state.historyAction).toBe("PUSH"));

    await act(async () => {
      await router.navigate(-1);
    });

    await waitFor(() => expect(goBack).toHaveBeenCalledTimes(1));
    expect(router.state.location.pathname).toBe("/game/impostor/local");
  });
});
