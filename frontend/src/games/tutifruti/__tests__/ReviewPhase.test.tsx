import { describe, test, expect, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { RoomPublicState } from "@juntada/shared-types";
import { RoundView } from "../RoundView";
import { makePlayers, makeRoom } from "./roundViewFixtures";

vi.mock("../components/LetterBackdrop", () => ({ LetterBackdrop: () => null }));
vi.mock("../../../components/game-kit/hooks/usePrefersReducedMotion", () => ({ usePrefersReducedMotion: () => true }));

const me = { playerId: "p1", roomCode: "TEST1" };
const myPlayer = { id: "p1", accountId: "p1", name: "Jugador 1", ready: false, online: true, hasVoted: false };

function renderReview(round: Record<string, unknown>, config: Record<string, unknown> = {}) {
  const send = vi.fn();
  const room: RoomPublicState = makeRoom("review", round, makePlayers(2), config);
  render(<RoundView room={room} me={me} myPlayer={myPlayer} myRole={null} wordReveal={null} isHost={true} send={send} />);
  return send;
}

// A (player 2's word, starts with the round letter "A") in "Nombre"; "Arcoíris" in "Color".
const answers = { p2: { nombre: "Ana", color: "Arcoíris" } };

describe("Tutifrutti review — header", () => {
  test("shows the title and whether it's anonymous", () => {
    renderReview({ answers });
    expect(screen.getByText("Revisión")).toBeInTheDocument();
    expect(screen.getByText("Anónima")).toBeInTheDocument();
    expect(screen.queryByText("Jugador 2")).not.toBeInTheDocument();
  });

  test("with showAuthor it says so and names each word's author", () => {
    renderReview({ answers }, { showAuthor: true });
    expect(screen.getByText("Con autores")).toBeInTheDocument();
    expect(screen.getAllByText("Jugador 2").length).toBeGreaterThan(0);
  });
});

describe("Tutifrutti review — votes", () => {
  test("voting sends mark_word, and tapping the same vote again withdraws it", async () => {
    const user = userEvent.setup();
    const send = renderReview({ answers, marks: { p2: { nombre: { p1: true } } } });
    const vale = screen.getByRole("button", { name: "Vale: Ana" });
    expect(vale).toHaveAttribute("aria-pressed", "true");

    await user.click(vale);
    expect(send).toHaveBeenCalledWith({ type: "mark_word", targetPlayerId: "p2", categoryId: "nombre", valid: null });
    await user.click(screen.getByRole("button", { name: "No vale: Ana" }));
    expect(send).toHaveBeenCalledWith({ type: "mark_word", targetPlayerId: "p2", categoryId: "nombre", valid: false });
  });

  test("each vote shows who cast it, and the verdict stamp appears", () => {
    renderReview({ answers, marks: { p2: { nombre: { p2: false } } } });
    expect(screen.getByRole("img", { name: "Jugador 2: no vale" })).toBeInTheDocument();
    const nombre = screen.getByRole("region", { name: "Nombre" });
    expect(within(nombre).getByText("NO VALE")).toHaveAttribute("aria-hidden", "false");
  });

  test("a word with the wrong letter is stamped NO VALE from the start", () => {
    renderReview({ answers: { p2: { nombre: "Beto" } } });
    expect(screen.getByText("NO VALE")).toHaveAttribute("aria-hidden", "false");
  });

  test("no muestra etiquetas de 'tuya' ni de 'no empieza con la letra'", () => {
    renderReview({ answers: { p1: { nombre: "Ana" }, p2: { nombre: "Beto" } } });
    expect(screen.queryByText("tuya")).not.toBeInTheDocument();
    expect(screen.queryByText(/no empieza con/)).not.toBeInTheDocument();
  });
});

describe("Tutifrutti review — bar", () => {
  test("confirma la revisión y no muestra el aviso de palabras sin votos", async () => {
    const user = userEvent.setup();
    const send = renderReview({ answers, marks: { p2: { nombre: { p1: true } } } });
    expect(screen.queryByText(/sin votos/)).not.toBeInTheDocument();
    expect(screen.getByText(/Confirmaron:/)).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Confirmar revisión" }));
    expect(send).toHaveBeenCalledWith({ type: "confirm_review" });
  });

  test("after confirming, votes lock and it waits for the rest", () => {
    renderReview({ answers, reviewConfirmed: { p1: true } });
    expect(screen.getByRole("button", { name: "Confirmaste · esperando al resto" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Vale: Ana" })).toBeDisabled();
    expect(screen.getByRole("img", { name: "Jugador 1: confirmó" })).toBeInTheDocument();
  });
});

describe("Tutifrutti review — phone paging", () => {
  test("one category at a time, with ‹ › disabled at the ends", async () => {
    const user = userEvent.setup();
    renderReview({ answers });
    const nombre = screen.getByRole("region", { name: "Nombre" });
    const color = screen.getByRole("region", { name: "Color" });
    expect(color.className).toContain("hidden");
    expect(within(nombre).getByRole("button", { name: "Categoría anterior" })).toBeDisabled();
    expect(within(nombre).getByText("1/2")).toBeInTheDocument();

    await user.click(within(nombre).getByRole("button", { name: "Categoría siguiente" }));
    expect(nombre.className).toContain("hidden");
    expect(color.className).not.toContain("hidden");
    expect(within(color).getByRole("button", { name: "Categoría siguiente" })).toBeDisabled();
  });
});
