import { describe, test, expect, vi } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { RoomPublicState } from "@juntada/shared-types";
import { RoundView } from "../RoundView";
import { makePlayers, makeRoom } from "./roundViewFixtures";

vi.mock("../components/LetterBackdrop", () => ({ LetterBackdrop: () => null }));
vi.mock("../../../components/game-kit/hooks/usePrefersReducedMotion", () => ({ usePrefersReducedMotion: () => true }));

const me = { playerId: "p1", roomCode: "TEST1" };
const player = (ready = false) => ({ id: "p1", accountId: "p1", name: "Jugador 1", ready, online: true, hasVoted: false });

function renderWriting(room: RoomPublicState, { send = vi.fn(), ready = false, answers = {} as Record<string, string> } = {}) {
  const view = (r: RoomPublicState) => (
    <RoundView room={r} me={me} myPlayer={player(ready)} myRole={{ myAnswers: answers }} wordReveal={null} isHost={true} send={send} />
  );
  const utils = render(view(room));
  return { ...utils, send, rerenderRoom: (r: RoomPublicState) => utils.rerender(view(r)) };
}

const field = (label: string) => screen.getByLabelText(label) as HTMLInputElement;

describe("Tutifrutti writing — answers", () => {
  test("each category is a labelled field with the reference's input settings", () => {
    renderWriting(makeRoom("writing"));
    const nombre = field("Nombre");
    expect(nombre).toHaveAttribute("placeholder", "Con A…");
    expect(nombre).toHaveAttribute("maxlength", "30");
    expect(nombre).toHaveAttribute("autocomplete", "off");
    expect(nombre).toHaveAttribute("autocapitalize", "words");
    expect(nombre).toHaveAttribute("spellcheck", "false");
    expect(nombre).toHaveAttribute("enterkeyhint", "next");
  });

  test("typing an answer eventually submits it", async () => {
    const user = userEvent.setup();
    const { send } = renderWriting(makeRoom("writing"));
    await user.type(field("Nombre"), "Ana");
    await waitFor(() => expect(send).toHaveBeenCalledWith({ type: "submit_answers", answers: { nombre: "Ana" } }));
  });

  test("Enter moves to the next category", async () => {
    const user = userEvent.setup();
    renderWriting(makeRoom("writing"));
    await user.click(field("Nombre"));
    await user.keyboard("{Enter}");
    expect(field("Color")).toHaveFocus();
  });

  test("a word that doesn't start with the letter is flagged when leaving the field", () => {
    renderWriting(makeRoom("writing"));
    fireEvent.change(field("Nombre"), { target: { value: "Pedro" } });
    fireEvent.blur(field("Nombre"));
    expect(field("Nombre")).toHaveAttribute("aria-invalid", "true");
    fireEvent.change(field("Nombre"), { target: { value: "Ana" } });
    fireEvent.blur(field("Nombre"));
    expect(field("Nombre")).toHaveAttribute("aria-invalid", "false");
  });
});

describe("Tutifrutti writing — timer mode", () => {
  test("'Ya terminé' right after typing flushes the pending answer first", async () => {
    const user = userEvent.setup();
    const { send } = renderWriting(makeRoom("writing"));
    // Faster than the 400ms submit debounce: the word must still go out before player_ready.
    await user.type(field("Nombre"), "Ana");
    await user.click(screen.getByRole("button", { name: "Ya terminé" }));
    const calls = send.mock.calls.map(c => c[0]);
    const submit = calls.findIndex(c => c.type === "submit_answers");
    const ready = calls.findIndex(c => c.type === "player_ready");
    expect(calls[submit]).toEqual({ type: "submit_answers", answers: { nombre: "Ana" } });
    expect(submit).toBeLessThan(ready);
  });

  test("once done, the fields lock and it says so", () => {
    renderWriting(makeRoom("writing"), { ready: true, answers: { nombre: "Ana" } });
    expect(field("Nombre")).toBeDisabled();
    expect(screen.getByText("Marcaste que ya terminaste — esperando a los demás")).toBeInTheDocument();
    expect(screen.getByText("0 de 2 jugadores ya terminaron")).toBeInTheDocument();
  });
});

describe("Tutifrutti writing — ¡Basta! mode", () => {
  test("¡Basta! stays disabled until every category is filled, then calls it (after flushing)", async () => {
    const user = userEvent.setup();
    const { send } = renderWriting(makeRoom("writing", { endMode: "basta" }));
    expect(screen.getByRole("button", { name: "Completá las 2 para cantar ¡Basta!" })).toBeDisabled();
    expect(screen.getByText("0/2 completas")).toBeInTheDocument();

    await user.type(field("Nombre"), "Ana");
    await user.type(field("Color"), "Azul");
    expect(screen.getByText("2/2 completas")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "¡BASTA!" }));

    // Whatever the debounce didn't send yet is flushed first: both words are out before call_basta.
    const calls = send.mock.calls.map(c => c[0]);
    expect(calls.at(-1)).toEqual({ type: "call_basta" });
    const sent = Object.assign({}, ...calls.filter(c => c.type === "submit_answers").map(c => c.answers));
    expect(sent).toEqual({ nombre: "Ana", color: "Azul" });
  });

  test("Ctrl+Enter calls ¡Basta! only once it's enabled", async () => {
    const user = userEvent.setup();
    const { send } = renderWriting(makeRoom("writing", { endMode: "basta" }), { answers: { nombre: "Ana" } });
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(send).not.toHaveBeenCalledWith({ type: "call_basta" });

    await user.type(field("Color"), "Azul");
    await user.keyboard("{Control>}{Enter}{/Control}");
    expect(send).toHaveBeenCalledWith({ type: "call_basta" });
  });

  test("rivals show their real progress from the server", () => {
    renderWriting(makeRoom("writing", { endMode: "basta", progressByPlayer: { p1: 0, p2: 1 } }));
    expect(screen.getByLabelText("1/2")).toBeInTheDocument();
  });
});

describe("Tutifrutti writing — the slam", () => {
  const writing = (over: Record<string, unknown> = {}) => makeRoom("writing", { endMode: "basta", ...over });
  const review = (over: Record<string, unknown> = {}, players = makePlayers(2)) =>
    makeRoom("review", { endMode: "basta", ...over }, players);

  test("names who called ¡Basta! when writing ends live", async () => {
    const { rerenderRoom } = renderWriting(writing());
    rerenderRoom(review({ bastaBy: "p2" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("¡BASTA!");
    expect(screen.getByRole("alert")).toHaveTextContent("Lo cantó Jugador 2");
  });

  test("says the clock ran out, or that everyone finished", async () => {
    const first = renderWriting(writing({ endMode: "timer" }));
    first.rerenderRoom(review({ endMode: "timer" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("¡TIEMPO!Se terminó el reloj");
    first.unmount();

    const everyoneReady = makePlayers(2).map(p => ({ ...p, ready: true }));
    const second = renderWriting(writing({ endMode: "timer" }));
    second.rerenderRoom(review({ endMode: "timer" }, everyoneReady));
    expect(await screen.findByRole("alert")).toHaveTextContent("¡LISTOS!Terminaron todos");
  });

  test("doesn't show when joining already in review (reconnect)", () => {
    renderWriting(review({ bastaBy: "p2" }));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
