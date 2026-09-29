import { describe, test, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { RoomPublicState } from "@juntada/shared-types";
import { RoundView } from "../RoundView";
import { makePlayers, makeRoom } from "./roundViewFixtures";

vi.mock("../components/LetterBackdrop", () => ({ LetterBackdrop: () => null }));
// Reduced motion: the standings show their final state right away.
vi.mock("../../../components/game-kit/hooks/usePrefersReducedMotion", () => ({ usePrefersReducedMotion: () => true }));

const me = { playerId: "p1", roomCode: "TEST1" };
const myPlayer = { id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false };
const b = (word: string, points: number) => ({
  word,
  points,
  valid: points > 0,
  wrongLetter: false,
  duplicate: points === 5,
  ticks: 0,
  crosses: 0,
});

function renderResult(round: Record<string, unknown> = {}, isHost = true) {
  const send = vi.fn();
  const room: RoomPublicState = makeRoom(
    "result",
    {
      roundNumber: 2,
      pointsByPlayer: { p1: 20, p2: 5 },
      breakdown: { p1: { nombre: b("Ana", 20), color: b("", 0) }, p2: { nombre: b("Alba", 5), color: b("Azul", 0) } },
      ...round,
    },
    makePlayers(2),
    { score: { p1: 20, p2: 35 } },
  );
  render(<RoundView room={room} me={me} myPlayer={myPlayer} myRole={null} wordReveal={null} isHost={isHost} send={send} />);
  return send;
}

describe("Tutifrutti results — round", () => {
  test("shows the round, the letter and my words with their points", () => {
    renderResult();
    expect(screen.getByRole("heading", { name: "Puntos de la ronda 2" })).toBeInTheDocument();
    expect(screen.getByText("Letra A")).toBeInTheDocument();
    const myWords = screen.getByText("Tus palabras").nextElementSibling!;
    expect(myWords).toHaveTextContent("Ana+20");
  });

  test("says so when I wrote nothing", () => {
    renderResult({ breakdown: { p1: {}, p2: { nombre: b("Alba", 10) } } });
    expect(screen.getByText("No escribiste nada")).toBeInTheDocument();
  });

  test("lists every answer, with 'sin respuesta' for blanks and the round total", () => {
    renderResult();
    const table = screen.getByRole("table");
    expect(within(table).getByText("★ 20")).toBeInTheDocument();
    expect(within(table).getAllByText("sin respuesta")).toHaveLength(1);
    expect(within(table).getByText("+5")).toBeInTheDocument();
  });

  test("orders the standings by the new total and lets the host play another round", async () => {
    const user = userEvent.setup();
    const send = renderResult();
    const rows = within(screen.getByRole("list", { name: "Tabla de posiciones" })).getAllByRole("listitem");
    expect(rows[0]).toHaveTextContent("Jugador 2");
    expect(rows[0]).toHaveTextContent("35");
    await user.click(screen.getByRole("button", { name: "Otra ronda" }));
    expect(send).toHaveBeenCalledWith({ type: "start_round" });
  });

  test("guests wait for the host", () => {
    renderResult({}, false);
    expect(screen.queryByRole("button", { name: "Otra ronda" })).not.toBeInTheDocument();
    expect(screen.getByText("Esperando a que el anfitrión inicie una nueva ronda...")).toBeInTheDocument();
  });
});

describe("Tutifrutti results — final", () => {
  test("everyone (not just the host) gets 'Ver resultados finales' on the last round and votes with it", async () => {
    const user = userEvent.setup();
    const send = renderResult({ isFinalRound: true }, false);
    expect(screen.queryByRole("button", { name: "Otra ronda" })).not.toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Ver resultados finales" }));
    expect(send).toHaveBeenCalledWith({ type: "show_final_standings" });
  });

  test("after voting it shows how many are still missing", () => {
    renderResult({ isFinalRound: true, finalVotes: { p1: true } });
    expect(screen.queryByRole("button", { name: "Ver resultados finales" })).not.toBeInTheDocument();
    expect(screen.getByText(/Listo — esperando a los demás \(1\/2\)/)).toBeInTheDocument();
  });

  test("the final standings show 'Jugar de nuevo' for the host once the server opens them", async () => {
    const user = userEvent.setup();
    const send = renderResult({ isFinalRound: true, showFinalStandings: true });
    expect(await screen.findByRole("heading", { name: "Fin del juego" }, { timeout: 3000 })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Jugar de nuevo" }));
    expect(send).toHaveBeenCalledWith({ type: "new_game" });
  });

  test("guests transition to final standings when showFinalStandings arrives from server", async () => {
    renderResult({ isFinalRound: true, showFinalStandings: true }, false);
    expect(await screen.findByRole("heading", { name: "Fin del juego" }, { timeout: 3000 })).toBeInTheDocument();
  });
});
