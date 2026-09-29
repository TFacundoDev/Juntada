import { describe, test, expect, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalGame } from "../LocalGame";

// Each round opens with the "Ronda N" intro before the first handoff.
async function passRoundIntro() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1500);
  });
}

// Show phase (5s) plus the target's dissolve before guessing starts.
async function passShowPhase() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(5100);
  });
  await act(async () => {
    await vi.advanceTimersByTimeAsync(1000);
  });
}

async function playColorGuess(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole("button", { name: "Ver el color" }));
  expect(screen.getByTestId("target-orb")).toBeInTheDocument();
  await passShowPhase();
  await user.click(screen.getByRole("button", { name: "Es este" }));
  // The panel's confirm bounce plays before the device is handed over.
  await act(async () => {
    await vi.advanceTimersByTimeAsync(300);
  });
}

// The round's result reveals itself step by step (split, score, wheel,
// table) before the next-round button shows up.
async function advanceRevealCountdown() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(6500);
  });
}

describe("Encuentra el Color Correcto LocalGame", () => {
  test("renders the setup screen with a default player", () => {
    render(<LocalGame />);
    expect(screen.getByText("Jugador 1")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Empezar a jugar" })).toBeInTheDocument();
  });

  test("adds and removes players before starting", async () => {
    const user = userEvent.setup();
    render(<LocalGame />);
    await user.type(screen.getByPlaceholderText("Nombre"), "Jugador 2");
    await user.click(screen.getByRole("button", { name: "Sumar" }));
    expect(screen.getByText("Jugador 2")).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "✕" })[1]);
    expect(screen.queryByText("Jugador 2")).not.toBeInTheDocument();
  });

  test("plays a full single-player match down to the results screen", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup();
    render(<LocalGame />);

    await user.click(screen.getByRole("button", { name: "Configuración" }));
    await user.click(screen.getByRole("button", { name: "3" })); // 3 rounds
    await user.click(screen.getByRole("button", { name: "Empezar a jugar" }));

    for (let round = 0; round < 3; round++) {
      await passRoundIntro();
      await playColorGuess(user);
      await advanceRevealCountdown();
      const isLast = round === 2;
      await user.click(screen.getByRole("button", { name: isLast ? "Ver cómo terminó" : "Siguiente ronda" }));
    }

    // The final: who won and the palette with one row per round.
    expect(screen.getByRole("heading", { name: "Ganó Jugador 1" })).toBeInTheDocument();
    expect(screen.getByText(/en 3 rondas · la paleta de la partida:/)).toBeInTheDocument();
    expect(screen.getByText("R3")).toBeInTheDocument();

    // "Nueva partida" goes back to setting up players, like the online lobby.
    await user.click(screen.getByRole("button", { name: "Nueva partida" }));
    expect(screen.getByRole("button", { name: "Empezar a jugar" })).toBeInTheDocument();
    vi.useRealTimers();
  });

  test("with two players, both guess the same target before the round reveals scores together", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup();
    render(<LocalGame />);

    await user.type(screen.getByPlaceholderText("Nombre"), "Jugador 2");
    await user.click(screen.getByRole("button", { name: "Sumar" }));
    await user.click(screen.getByRole("button", { name: "Configuración" }));
    await user.click(screen.getByRole("button", { name: "3" }));
    await user.click(screen.getByRole("button", { name: "Empezar a jugar" }));

    await passRoundIntro();
    expect(screen.getByText("Jugador 1")).toBeInTheDocument();
    await playColorGuess(user);

    // Second player's turn within the same round — no scores shown yet.
    expect(screen.getByText("Jugador 2")).toBeInTheDocument();
    expect(screen.queryByText("Resultados")).not.toBeInTheDocument();
    await playColorGuess(user);
    await advanceRevealCountdown();

    // Both played this round — reveal shows both names with scores (each
    // name shows up twice: once as the row header, once as the guess swatch caption).
    expect(screen.getAllByText("Jugador 1").length).toBeGreaterThan(0);
    expect(screen.getAllByText("Jugador 2").length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Siguiente ronda" })).toBeInTheDocument();

    vi.useRealTimers();
  });

  test("with a guess timer configured, running out of time auto-confirms whatever's selected", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup();
    render(<LocalGame />);

    await user.click(screen.getByRole("button", { name: "Configuración" }));
    await user.click(screen.getByRole("button", { name: "5s" }));
    await user.click(screen.getByRole("button", { name: "Empezar a jugar" }));
    await passRoundIntro();

    await user.click(screen.getByRole("button", { name: "Ver el color" }));
    await passShowPhase(); // guess phase (with its own 5s timer) starts
    expect(screen.getByRole("timer")).toBeInTheDocument();

    await act(async () => {
      await vi.advanceTimersByTimeAsync(5100); // guess timer runs out without clicking "Es este"
    });
    await advanceRevealCountdown();

    expect(screen.getByRole("region", { name: "Resultado de la ronda" })).toBeInTheDocument();
    vi.useRealTimers();
  });
});
