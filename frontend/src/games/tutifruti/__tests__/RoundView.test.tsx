import { describe, test, expect, vi, afterEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { makePlayers, makeRoom } from "./roundViewFixtures";
import { RoundView } from "../RoundView";

// The floating background letters are random and purely decorative — out of
// the way so text queries like getByText("A") only see the real letter.
vi.mock("../components/LetterBackdrop", () => ({ LetterBackdrop: () => null }));
// Reduced motion: the draw wheel spins 600ms (like the reference) instead of
// 3.8s, so the tests can wait for the real spin → reveal sequence.
vi.mock("../../../components/game-kit/hooks/usePrefersReducedMotion", () => ({ usePrefersReducedMotion: () => true }));

afterEach(() => vi.useRealTimers());

describe("Tutifrutti RoundView — result phase", () => {
  test("reveals standings instantly, and the host can start a new round", async () => {
    const send = vi.fn();
    render(
      <RoundView
        room={makeRoom("result", { pointsByPlayer: { p1: 10, p2: 5 } }, makePlayers(2))}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={null}
        wordReveal={null}
        isHost={true}
        send={send}
      />,
    );

    expect(screen.getByText("Clasificación")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Nueva ronda" }));
    expect(send).toHaveBeenCalledWith({ type: "start_round" });
  });

  test("the final round shows the round result first, then a curtain fade into the final standings", async () => {
    render(
      <RoundView
        room={makeRoom("result", { pointsByPlayer: { p1: 10, p2: 5 }, isFinalRound: true })}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={null}
        wordReveal={null}
        isHost={true}
        send={vi.fn()}
      />,
    );

    expect(screen.getByText("Puntos de la ronda")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nueva ronda" })).not.toBeInTheDocument();
    const showFinalBtn = screen.getByRole("button", { name: "Ver resultados finales" });

    const user = userEvent.setup();
    await user.click(showFinalBtn);

    // The curtain shows a loading message while it covers the screen, held
    // for a beat before it lifts on the standings underneath.
    expect(await screen.findByText("Cargando resultados finales...", {}, { timeout: 1000 })).toBeInTheDocument();
    expect(await screen.findByText("Fin del juego", {}, { timeout: 3000 })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Nueva partida" })).toBeInTheDocument();
  });
});
