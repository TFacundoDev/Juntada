import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import { FinalScreen } from "../components/final/FinalScreen";
import { renderWithSfx } from "./sfxTestUtils";

const players = [
  { id: "a", name: "Ana", total: 17.5 },
  { id: "b", name: "Beto", total: 12.25 },
];
const rows = [
  {
    target: "#336699",
    cells: [
      { id: "a", name: "Ana", guess: "#3366aa", score: 9.4 },
      { id: "b", name: "Beto", guess: "#ff0000", score: 3.1 },
    ],
  },
  { target: "#ffcc00", cells: [{ id: "a", name: "Ana", guess: "#ffdd00", score: 8.1 }] },
];

describe("FinalScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the winner, their points and one palette row per round", () => {
    renderWithSfx(<FinalScreen players={players} rows={rows} meId="b" action={null} />);
    expect(screen.getByRole("heading", { name: "Ganó Ana" })).toBeInTheDocument();
    expect(screen.getByText("17.50 puntos en 2 rondas · la paleta de la partida:")).toBeInTheDocument();
    expect(screen.getByText("R1")).toBeInTheDocument();
    expect(screen.getByText("R2")).toBeInTheDocument();
    expect(screen.getByText("9.4")).toBeInTheDocument();
  });

  it("plays the fanfare when I won", () => {
    const { sfx } = renderWithSfx(<FinalScreen players={players} rows={rows} meId="a" action={null} />);
    expect(screen.getByRole("heading", { name: "¡Ganaste!" })).toBeInTheDocument();
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(sfx.play).toHaveBeenCalledWith("fanfare");
  });

  it("plays the verdict chord when someone else won", () => {
    const { sfx } = renderWithSfx(<FinalScreen players={players} rows={rows} meId="b" action={null} />);
    act(() => {
      vi.advanceTimersByTime(900);
    });
    expect(sfx.play).toHaveBeenCalledWith("verdict", 6);
    expect(sfx.play).not.toHaveBeenCalledWith("fanfare");
  });

  it("renders the given action (Nueva partida)", () => {
    renderWithSfx(
      <FinalScreen
        players={players}
        rows={rows}
        meId={null}
        action={
          <button type="button" onClick={() => {}}>
            Nueva partida
          </button>
        }
      />,
    );
    expect(screen.getByRole("button", { name: "Nueva partida" })).toBeInTheDocument();
  });
});
