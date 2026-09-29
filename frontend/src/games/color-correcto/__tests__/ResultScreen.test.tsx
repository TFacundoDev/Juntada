import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, screen } from "@testing-library/react";
import { ResultScreen } from "../components/result/ResultScreen";
import type { ResultPlayer } from "../types/result";
import { renderWithSfx } from "./sfxTestUtils";

const players: ResultPlayer[] = [
  { id: "me", name: "Ana", guess: "#3366aa", score: 9.3, before: 4, after: 13.3 },
  { id: "b", name: "Beto", guess: "#ff0000", score: 3.2, before: 12, after: 15.2 },
  { id: "c", name: "Caro", guess: null, score: null, before: 1, after: 1 },
];

const actions = (shown: boolean) => (shown ? <button type="button">Siguiente ronda</button> : null);

// En pasos: cada etapa arranca sus conteos recién cuando React confirma el
// render, al cerrar cada act.
async function finishReveal() {
  for (let i = 0; i < 20; i++) await act(() => vi.advanceTimersByTimeAsync(400));
}

describe("ResultScreen", () => {
  beforeEach(() => {
    // Los conteos usan requestAnimationFrame: también va con el reloj falso.
    vi.useFakeTimers({
      shouldAdvanceTime: true,
      toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval", "Date", "requestAnimationFrame", "cancelAnimationFrame"],
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("reveals in order with the reference's sounds and ends with the viewer on me", async () => {
    const { sfx } = renderWithSfx(<ResultScreen target="#3366aa" players={players} meId="me" actions={actions} />);
    expect(sfx.play).toHaveBeenCalledWith("whoosh");
    expect(screen.queryByRole("radiogroup")).not.toBeInTheDocument();
    await finishReveal();

    expect(sfx.play).toHaveBeenCalledWith("verdict", 9.3);
    expect(sfx.vibrate).toHaveBeenCalledWith([30, 40, 80]);
    expect(screen.getByText("Casi perfecto")).toBeInTheDocument();
    expect(screen.getByText("9.30")).toBeInTheDocument();
    const chips = screen.getAllByRole("radio");
    expect(chips.map(c => c.getAttribute("aria-label"))).toEqual(["Vos: 9.30", "Beto: 3.20"]);
    expect(chips[0]).toHaveAttribute("aria-checked", "true");
    expect(screen.getByRole("button", { name: "Siguiente ronda" })).toBeInTheDocument();
  });

  it("switches the viewer to another player from a chip, the arrows or the table", async () => {
    const { sfx } = renderWithSfx(<ResultScreen target="#3366aa" players={players} meId="me" actions={actions} />);
    await finishReveal();

    fireEvent.click(screen.getByRole("radio", { name: "Beto: 3.20" }));
    await act(() => vi.advanceTimersByTimeAsync(600));
    expect(screen.getByText("Estás viendo el color de Beto")).toBeInTheDocument();
    expect(screen.getByText("Beto: Ni cerca")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Ver la comparación de Beto/ })).toHaveAttribute("aria-pressed", "true");
    expect(sfx.vibrate).toHaveBeenCalledWith(8);

    fireEvent.keyDown(screen.getByRole("radiogroup"), { key: "ArrowRight" });
    expect(screen.getByRole("radio", { name: "Vos: 9.30" })).toHaveAttribute("aria-checked", "true");

    fireEvent.click(screen.getByRole("button", { name: /Ver la comparación de Beto/ }));
    expect(screen.getByRole("radio", { name: "Beto: 3.20" })).toHaveAttribute("aria-checked", "true");
  });

  it("shows a player without a guess only in the table", async () => {
    renderWithSfx(<ResultScreen target="#3366aa" players={players} meId="me" actions={actions} />);
    await finishReveal();
    expect(screen.getByText("no eligió")).toBeInTheDocument();
    expect(screen.queryByRole("radio", { name: /Caro/ })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Ver la comparación de Caro/ })).not.toBeInTheDocument();
  });

  it("orders the table by the new totals once counted", async () => {
    renderWithSfx(<ResultScreen target="#3366aa" players={players} meId="me" actions={actions} />);
    await finishReveal();
    const names = screen.getAllByRole("button", { name: /Ver la comparación/ }).map(b => b.getAttribute("aria-label"));
    expect(names[0]).toMatch(/Beto/);
    expect(screen.getByText("15.20")).toBeInTheDocument();
  });

  it("starts on the round's best, by name, when there is no 'me' (local)", async () => {
    renderWithSfx(<ResultScreen target="#3366aa" players={players} meId={null} actions={actions} />);
    await finishReveal();
    expect(screen.getByText("Ana: Casi perfecto")).toBeInTheDocument();
    expect(screen.getByRole("radio", { name: "Ana: 9.30" })).toHaveAttribute("aria-checked", "true");
  });

  it("shows the final state at once, without sounds, when arriving from a hidden tab", () => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const { sfx } = renderWithSfx(<ResultScreen target="#3366aa" players={players} meId="me" actions={actions} />);
    expect(sfx.play).not.toHaveBeenCalled();
    expect(screen.getByRole("radiogroup")).toBeInTheDocument();
    expect(screen.getByText("Casi perfecto")).toBeInTheDocument();
  });

  it("renders player names as plain text", async () => {
    const evil = [{ ...players[1], name: "<img src=x onerror=alert(1)>" }];
    renderWithSfx(<ResultScreen target="#3366aa" players={evil} meId={null} actions={actions} />);
    await finishReveal();
    expect(document.querySelector("img")).toBeNull();
  });
});
