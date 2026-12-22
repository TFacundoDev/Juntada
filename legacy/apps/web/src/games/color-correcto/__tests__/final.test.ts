import { describe, expect, it } from "vitest";
import { chipDelay, finalSubtitle, finalTitle, paletteRows, tileDelay, winnersOf } from "../utils/final";

const ana = { id: "a", name: "Ana", total: 21.5 };
const beto = { id: "b", name: "Beto", total: 18 };
const caro = { id: "c", name: "Caro", total: 21.5 };

describe("winnersOf", () => {
  it("returns the top total, several on a tie to the hundredth", () => {
    expect(winnersOf([ana, beto])).toEqual([ana]);
    expect(winnersOf([ana, beto, caro])).toEqual([ana, caro]);
    expect(winnersOf([ana, { ...beto, total: 21.501 }])).toHaveLength(2);
    expect(winnersOf([])).toEqual([]);
  });
});

describe("finalTitle", () => {
  it("celebrates me, or names the winner", () => {
    expect(finalTitle([ana], "a")).toBe("¡Ganaste!");
    expect(finalTitle([ana], "b")).toBe("Ganó Ana");
    expect(finalTitle([ana], null)).toBe("Ganó Ana");
  });

  it("names everyone on a tie, me first as vos", () => {
    expect(finalTitle([ana, caro], null)).toBe("Ganaron Ana y Caro");
    expect(finalTitle([ana, caro], "c")).toBe("Ganaron vos y Ana");
    expect(finalTitle([ana, beto, caro], null)).toBe("Ganaron Ana, Beto y Caro");
  });
});

describe("finalSubtitle", () => {
  it("reads like the reference", () => {
    expect(finalSubtitle(21.5, 3)).toBe("21.50 puntos en 3 rondas · la paleta de la partida:");
    expect(finalSubtitle(9, 1)).toBe("9.00 puntos en 1 ronda · la paleta de la partida:");
  });
});

describe("paletteRows", () => {
  it("builds one row per round with each player that guessed, in room order", () => {
    const rows = paletteRows(
      [
        { target: "#111111", guesses: { b: "#222222", a: "#333333" }, scores: { b: 4, a: 8 } },
        { target: "#444444", guesses: { a: "#555555" }, scores: { a: 6 } },
      ],
      [
        { id: "a", name: "Ana" },
        { id: "b", name: "Beto" },
      ],
    );
    expect(rows).toEqual([
      {
        target: "#111111",
        cells: [
          { id: "a", name: "Ana", guess: "#333333", score: 8 },
          { id: "b", name: "Beto", guess: "#222222", score: 4 },
        ],
      },
      { target: "#444444", cells: [{ id: "a", name: "Ana", guess: "#555555", score: 6 }] },
    ]);
  });
});

describe("paletteRows with an incomplete history", () => {
  it("skips rounds missing their data", () => {
    expect(paletteRows([{}, { target: "#111111", guesses: {}, scores: {} }], [])).toEqual([{ target: "#111111", cells: [] }]);
  });
});

describe("palette cascade", () => {
  it("staggers rows and chips like the reference", () => {
    expect(tileDelay(2)).toBe(500);
    expect(chipDelay(1, 3)).toBe(250 + 200 + 180);
  });
});
