import { describe, test, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import type { RoomPublicState } from "@juntada/shared-types";
import { RoundView } from "../RoundView";
import { makePlayers, makeRoom } from "./roundViewFixtures";

vi.mock("../components/LetterBackdrop", () => ({ LetterBackdrop: () => null }));
vi.mock("../../../components/game-kit/hooks/usePrefersReducedMotion", () => ({ usePrefersReducedMotion: () => true }));

const b = (word: string, points: number) => ({
  word,
  points,
  valid: points > 0,
  wrongLetter: false,
  duplicate: false,
  ticks: 0,
  crosses: 0,
});
const TIE = { playerIds: ["p1", "p2"], attempt: 1 };

function renderAs(playerId: string, room: RoomPublicState, isHost = false) {
  const send = vi.fn();
  const myPlayer = room.players.find(p => p.id === playerId);
  render(
    <RoundView
      room={room}
      me={{ playerId, roomCode: "TEST1" }}
      myPlayer={myPlayer}
      myRole={null}
      wordReveal={null}
      isHost={isHost}
      send={send}
    />,
  );
  return send;
}

const threePlayers = () => makePlayers(3);

describe("Tutifrutti — desempate: pantalla de quien mira", () => {
  test("mientras escriben, ve quiénes desempatan y que solo mira, sin campos para escribir", () => {
    const room = makeRoom("writing", { tiebreak: TIE, roundNumber: 2, totalRounds: 1, progressByPlayer: { p1: 1, p2: 0 } }, threePlayers());
    renderAs("p3", room);

    expect(screen.getByText("Desempate")).toBeInTheDocument();
    expect(screen.getByText("¡Empate en el primer puesto!")).toBeInTheDocument();
    expect(screen.getByText(/Desempatan Jugador 1 y Jugador 2/)).toBeInTheDocument();
    expect(screen.getByText(/Estás mirando el desempate · están escribiendo/)).toBeInTheDocument();
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /BASTA/i })).not.toBeInTheDocument();
  });

  test("en la revisión muestra cuántos de los empatados ya confirmaron y no deja votar", () => {
    const room = makeRoom(
      "review",
      { tiebreak: TIE, roundNumber: 2, totalRounds: 1, reviewConfirmed: { p1: true }, answers: { p1: { nombre: "Ana" } } },
      threePlayers(),
    );
    renderAs("p3", room);

    expect(screen.getByText(/revisando las respuestas \(1\/2 confirmaron\)/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Confirmar revisión/ })).not.toBeInTheDocument();
  });

  test("quien sí desempata no ve la pantalla de espectador", () => {
    const room = makeRoom("writing", { tiebreak: TIE, roundNumber: 2, totalRounds: 1, progressByPlayer: {} }, threePlayers());
    renderAs("p1", room);

    expect(screen.queryByText(/Estás mirando el desempate/)).not.toBeInTheDocument();
    expect(screen.getAllByRole("textbox").length).toBeGreaterThan(0);
  });

  test("en el sorteo de la letra todos ven el aviso del desempate", () => {
    const room = makeRoom("setup", { tiebreak: { ...TIE, attempt: 2 }, roundNumber: 3, totalRounds: 1 }, threePlayers());
    renderAs("p3", room);

    expect(screen.getByText("Desempate 2")).toBeInTheDocument();
    expect(screen.getByText("¡Siguen empatados!")).toBeInTheDocument();
  });
});

describe("Tutifrutti — desempate: quién controla la letra", () => {
  const setupRoom = (playerIds: string[]) =>
    makeRoom("setup", { tiebreak: { playerIds, attempt: 1 }, roundNumber: 2, totalRounds: 1 }, threePlayers());

  test("si el anfitrión mira, un empatado puede confirmar la letra", () => {
    // p1 es el anfitrión y no empató.
    const send = renderAs("p2", setupRoom(["p2", "p3"]));
    screen.getByRole("button", { name: "Confirmar y empezar" }).click();
    expect(send).toHaveBeenCalledWith({ type: "confirm_letter" });
  });

  test("si el anfitrión empató, el otro empatado espera como siempre", () => {
    renderAs("p2", setupRoom(["p1", "p2"]));
    expect(screen.queryByRole("button", { name: "Confirmar y empezar" })).not.toBeInTheDocument();
    expect(screen.getByText("Esperando que confirmen la letra…")).toBeInTheDocument();
  });

  test("quien mira nunca controla la letra", () => {
    renderAs("p3", setupRoom(["p1", "p2"]));
    expect(screen.queryByRole("button", { name: "Confirmar y empezar" })).not.toBeInTheDocument();
  });
});

describe("Tutifrutti — desempate: resultados", () => {
  const tiebreakResult = (winnerIds: string[]) =>
    makeRoom(
      "result",
      {
        isFinalRound: true,
        roundNumber: 2,
        totalRounds: 1,
        tiebreak: { ...TIE, winnerIds },
        pointsByPlayer: { p1: 20, p2: winnerIds.length > 1 ? 20 : 5 },
        breakdown: { p1: { nombre: b("Ana", 20) }, p2: { nombre: b("Alba", winnerIds.length > 1 ? 20 : 5) } },
      },
      threePlayers(),
      { score: { p1: 30, p2: 30, p3: 10 } },
    );

  test("la tabla muestra solo a los empatados y el título habla del desempate", () => {
    renderAs("p1", tiebreakResult(["p1"]), true);

    expect(screen.getByRole("heading", { name: "Puntos del desempate" })).toBeInTheDocument();
    const table = screen.getByRole("table");
    expect(within(table).queryByText("Jugador 3")).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Ver resultados finales" })).toBeInTheDocument();
  });

  test("si siguen empatados el botón anuncia otro desempate", () => {
    renderAs("p1", tiebreakResult(["p1", "p2"]), true);

    expect(screen.getByRole("button", { name: "Otro desempate" })).toBeInTheDocument();
    expect(screen.getByText("Siguen empatados en el primer puesto: hay otro desempate.")).toBeInTheDocument();
  });

  test("en la última ronda común, con empate arriba, avisa que se viene el desempate", () => {
    const room = makeRoom(
      "result",
      {
        isFinalRound: true,
        roundNumber: 1,
        totalRounds: 1,
        pointsByPlayer: { p1: 20, p2: 20, p3: 0 },
        breakdown: { p1: { nombre: b("Ana", 20) }, p2: { nombre: b("Alba", 20) }, p3: {} },
      },
      threePlayers(),
      { score: { p1: 20, p2: 20, p3: 0 } },
    );
    renderAs("p1", room, true);

    expect(screen.getByText("Empate en el primer puesto: se juega un desempate.")).toBeInTheDocument();
  });

  test("sin empate no hay aviso", () => {
    const room = makeRoom(
      "result",
      {
        isFinalRound: true,
        roundNumber: 1,
        totalRounds: 1,
        pointsByPlayer: { p1: 20, p2: 5 },
        breakdown: { p1: { nombre: b("Ana", 20) }, p2: { nombre: b("Alba", 5) } },
      },
      makePlayers(2),
      { score: { p1: 20, p2: 5 } },
    );
    renderAs("p1", room, true);

    expect(screen.queryByText(/se juega un desempate/)).not.toBeInTheDocument();
  });
});

describe("Tutifrutti — desempate: podio final", () => {
  test("el ganador del desempate queda primero entre los empatados y se lo nombra", () => {
    const room = makeRoom(
      "result",
      {
        isFinalRound: true,
        showFinalStandings: true,
        roundNumber: 2,
        totalRounds: 1,
        tiebreak: { ...TIE, winnerIds: ["p2"] },
        pointsByPlayer: { p1: 0, p2: 10 },
        breakdown: { p1: {}, p2: { nombre: b("Alba", 10) } },
      },
      threePlayers(),
      // p1 va primero en la lista de la sala y empata con p2: sin desempate saldría 1.º.
      { score: { p1: 30, p2: 30, p3: 10 } },
    );
    renderAs("p3", room);

    expect(screen.getByText("Ganó el desempate")).toBeInTheDocument();
    // Cada columna del podio lleva el número de su puesto.
    const place = (name: RegExp) => within(screen.getByText(name).closest("p")!.parentElement as HTMLElement);
    expect(place(/^Jugador 2/).getByText("1")).toBeInTheDocument();
    expect(place(/^Jugador 1/).getByText("2")).toBeInTheDocument();
    expect(place(/^Jugador 3/).getByText("3")).toBeInTheDocument();
  });
});
