import { describe, test, expect, vi, afterEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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

describe("Tutifrutti RoundView — writing phase", () => {
  test("typing an answer eventually submits it", async () => {
    const user = userEvent.setup();
    const send = vi.fn();
    render(
      <RoundView
        room={makeRoom("writing")}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={{ myAnswers: {} }}
        wordReveal={null}
        isHost={true}
        send={send}
      />,
    );

    await user.type(screen.getAllByPlaceholderText("A...")[0], "Ana");

    await waitFor(() => {
      expect(send).toHaveBeenCalledWith({ type: "submit_answers", answers: { nombre: "Ana" } });
    });
  });

  test("clicking 'Ya terminé' right after typing flushes the pending answer instead of dropping it", async () => {
    const user = userEvent.setup();
    const send = vi.fn();
    render(
      <RoundView
        room={makeRoom("writing")}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={{ myAnswers: {} }}
        wordReveal={null}
        isHost={true}
        send={send}
      />,
    );

    // Type and immediately confirm, faster than the 400ms submit debounce —
    // the last word typed must still make it out before player_ready.
    await user.type(screen.getAllByPlaceholderText("A...")[0], "Ana");
    await user.click(screen.getByRole("button", { name: "Ya terminé" }));

    const calls = send.mock.calls.map(c => c[0]);
    expect(calls).toContainEqual({ type: "submit_answers", answers: { nombre: "Ana" } });
    expect(calls).toContainEqual({ type: "player_ready" });
    expect(calls.indexOf(calls.find(c => c.type === "submit_answers")!)).toBeLessThan(
      calls.indexOf(calls.find(c => c.type === "player_ready")!),
    );
  });

  test("marking 'Ya terminé' locks the answer fields against further edits", () => {
    render(
      <RoundView
        room={makeRoom("writing")}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: true, online: true, hasVoted: false }}
        myRole={{ myAnswers: { nombre: "Ana" } }}
        wordReveal={null}
        isHost={true}
        send={vi.fn()}
      />,
    );

    expect(screen.getAllByPlaceholderText("A...")[0]).toBeDisabled();
  });

  test("calling basta sends call_basta in basta mode", async () => {
    const user = userEvent.setup();
    const send = vi.fn();
    render(
      <RoundView
        room={makeRoom("writing", { endMode: "basta" })}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={{ myAnswers: {} }}
        wordReveal={null}
        isHost={true}
        send={send}
      />,
    );

    await user.click(screen.getByRole("button", { name: "¡BASTA!" }));
    // Asks for confirmation before actually cutting the round for everyone.
    await user.click(screen.getAllByRole("button", { name: "¡BASTA!" })[1]);
    expect(send).toHaveBeenCalledWith({ type: "call_basta" });
  });

  test("marking ready in timer mode sends player_ready", async () => {
    const user = userEvent.setup();
    const send = vi.fn();
    render(
      <RoundView
        room={makeRoom("writing")}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={{ myAnswers: {} }}
        wordReveal={null}
        isHost={true}
        send={send}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Ya terminé" }));
    expect(send).toHaveBeenCalledWith({ type: "player_ready" });
  });
});

describe("Tutifrutti RoundView — review phase", () => {
  test("marking a word valid sends mark_word", async () => {
    const user = userEvent.setup();
    const send = vi.fn();
    render(
      <RoundView
        room={makeRoom("review", { answers: { p1: { nombre: "Ana" } } })}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={null}
        wordReveal={null}
        isHost={true}
        send={send}
      />,
    );

    expect(screen.getByText("Ana")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Vale: Ana" }));
    expect(send).toHaveBeenCalledWith({ type: "mark_word", targetPlayerId: "p1", categoryId: "nombre", valid: true });
  });

  test("confirming review sends confirm_review", async () => {
    const user = userEvent.setup();
    const send = vi.fn();
    render(
      <RoundView
        room={makeRoom("review")}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={null}
        wordReveal={null}
        isHost={true}
        send={send}
      />,
    );

    await user.click(screen.getByRole("button", { name: /Confirmar puntajes/ }));
    expect(send).toHaveBeenCalledWith({ type: "confirm_review" });
  });

  test("author name is hidden by default", () => {
    render(
      <RoundView
        room={makeRoom("review", { answers: { p1: { nombre: "Ana" } } })}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={null}
        wordReveal={null}
        isHost={true}
        send={vi.fn()}
      />,
    );

    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.queryByText("Jugador 1")).not.toBeInTheDocument();
  });

  test("author name shows up when the host turns on showAuthor", () => {
    render(
      <RoundView
        room={makeRoom("review", { answers: { p1: { nombre: "Ana" } } }, makePlayers(2), { showAuthor: true })}
        me={{ playerId: "p1", roomCode: "TEST1" }}
        myPlayer={{ id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false }}
        myRole={null}
        wordReveal={null}
        isHost={true}
        send={vi.fn()}
      />,
    );

    expect(screen.getByText("Ana")).toBeInTheDocument();
    expect(screen.getByText("Jugador 1")).toBeInTheDocument();
  });
});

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
