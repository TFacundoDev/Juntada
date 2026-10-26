import { StrictMode } from "react";
import { describe, test, expect, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { RoomPublicState } from "@juntada/shared-types";
import { RoundView } from "../RoundView";
import { makeRoom, REVEAL, VISIBLE } from "./roundViewFixtures";

// The floating background letters are random and purely decorative — out of
// the way so text queries like getByText("A") only see the real letter.
vi.mock("../components/LetterBackdrop", () => ({ LetterBackdrop: () => null }));
// Reduced motion: the draw wheel spins 600ms (like the reference) instead of
// 3.8s, so the tests can wait for the real spin → reveal sequence.
vi.mock("../../../components/game-kit/hooks/usePrefersReducedMotion", () => ({ usePrefersReducedMotion: () => true }));

describe("Tutifrutti RoundView — setup phase", () => {
  beforeEach(() => sessionStorage.clear());

  const host = { id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false };
  const guest = { id: "p2", accountId: "p2", name: "Jugador 2", ready: false, online: true, hasVoted: false };
  const renderSetup = (room: RoomPublicState, isHost: boolean, send = vi.fn()) =>
    render(
      <RoundView
        room={room}
        me={{ playerId: isHost ? "p1" : "p2", roomCode: "TEST1" }}
        myPlayer={isHost ? host : guest}
        myRole={null}
        wordReveal={null}
        isHost={isHost}
        send={send}
      />,
    );

  test("the wheel spins to the round's letter, then the host can confirm it", async () => {
    const user = userEvent.setup();
    const send = vi.fn();
    renderSetup(makeRoom("setup"), true, send);

    expect(screen.getByText("Sorteando letra…")).toBeInTheDocument();
    expect(await screen.findByText("La letra es", {}, REVEAL)).toBeInTheDocument();
    expect(screen.getByText("A", VISIBLE)).toBeInTheDocument();
    await user.click(await screen.findByRole("button", { name: "Confirmar y empezar" }));
    expect(send).toHaveBeenCalledWith({ type: "confirm_letter" });
  });

  test("coming back to a round already drawn shows the letter without spinning again", () => {
    sessionStorage.setItem("tutifruti:drawn:TEST1:1", "1");
    renderSetup(makeRoom("setup", { roundNumber: 1 }), true);

    expect(screen.queryByText("Sorteando letra…")).not.toBeInTheDocument();
    expect(screen.getByText("La letra es")).toBeInTheDocument();
    expect(screen.getByText("A", VISIBLE)).toBeInTheDocument();
  });

  test("reconnecting doesn't spin again even when effects run twice (StrictMode)", async () => {
    sessionStorage.setItem("tutifruti:drawn:TEST1:1", "1");
    render(
      <StrictMode>
        <RoundView
          room={makeRoom("setup", { roundNumber: 1 })}
          me={{ playerId: "p2", roomCode: "TEST1" }}
          myPlayer={guest}
          myRole={null}
          wordReveal={null}
          isHost={false}
          send={vi.fn()}
        />
      </StrictMode>,
    );
    await new Promise(r => setTimeout(r, 400));
    expect(screen.queryByText("Sorteando letra…")).not.toBeInTheDocument();
    expect(screen.getByText("La letra es")).toBeInTheDocument();
  });

  test("the host's 'Cambiar letra' keeps spinning until the new letter arrives", async () => {
    sessionStorage.setItem("tutifruti:drawn:TEST1:1", "1");
    const user = userEvent.setup();
    const send = vi.fn();
    const { rerender } = renderSetup(makeRoom("setup", { roundNumber: 1 }), true, send);

    await user.click(screen.getByRole("button", { name: /Cambiar letra/ }));
    expect(send).toHaveBeenCalledWith({ type: "confirm_letter", reroll: true });
    expect(screen.getByText("Sorteando letra…")).toBeInTheDocument();

    rerender(
      <RoundView
        room={makeRoom("setup", { roundNumber: 1, letter: "M", rerollsUsed: 1 })}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={host}
        myRole={null}
        wordReveal={null}
        isHost={true}
        send={send}
      />,
    );
    expect(await screen.findByText("M", VISIBLE, REVEAL)).toBeInTheDocument();
    expect(screen.getByText("Letra cambiada 1 vez")).toBeInTheDocument();
  });

  test("guests wait for the host and see the letters already drawn", () => {
    sessionStorage.setItem("tutifruti:drawn:TEST1:3", "1");
    const room = { ...makeRoom("setup", { roundNumber: 3 }), roundHistory: [{ letter: "P" }, { letter: "S" }] };
    renderSetup(room, false);

    expect(screen.getByText("Esperando que el anfitrión confirme la letra…")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Confirmar y empezar" })).not.toBeInTheDocument();
    expect(screen.getByText("Ya salieron:")).toBeInTheDocument();
    expect(screen.getByText("P", VISIBLE)).toBeInTheDocument();
    expect(screen.getByText("S", VISIBLE)).toBeInTheDocument();
  });
});
