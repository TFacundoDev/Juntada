import { describe, expect, it } from "vitest";
import { answersMatrix, myWordChips, pointsKind, standings } from "../utils/results";
import { avatarBgClass } from "../utils/avatarColorClass";

const cats = [
  { id: "pais", label: "País", icon: "🌎" },
  { id: "color", label: "Color", icon: "🎨" },
];
const b = (word: string, points: number) => ({
  word,
  points,
  valid: points > 0,
  wrongLetter: false,
  duplicate: points === 5,
  ticks: 0,
  crosses: 0,
});
const breakdown = {
  a: { pais: b("Perú", 20), color: b("", 0) },
  b: { pais: b("Pera", 0), color: b("Púrpura", 5) },
};

describe("pointsKind", () => {
  it("maps 20/10/5/0 to the reference's styles", () => {
    expect([20, 10, 5, 0].map(pointsKind)).toEqual(["uni", "normal", "half", "zero"]);
  });
});

describe("myWordChips", () => {
  it("lists my words with their points, skipping blanks", () => {
    expect(myWordChips(cats, breakdown, "a")).toEqual([{ category: cats[0], word: "Perú", points: 20, kind: "uni" }]);
    expect(myWordChips(cats, breakdown, "z")).toEqual([]);
  });
});

describe("answersMatrix", () => {
  it("builds players × categories with 'no answer' cells and the round total", () => {
    const rows = answersMatrix(
      cats,
      [
        { id: "a", name: "Ana" },
        { id: "b", name: "Beto" },
      ],
      breakdown,
      { a: 20, b: 5 },
    );
    expect(rows[0]).toEqual({ id: "a", name: "Ana", cells: [{ word: "Perú", points: 20, kind: "uni" }, null], total: 20 });
    expect(rows[1].cells[0]).toEqual({ word: "Pera", points: 0, kind: "zero" });
  });
});

describe("standings", () => {
  it("orders by the total before and after the round", () => {
    const players = [
      { id: "a", name: "Ana" },
      { id: "b", name: "Beto" },
    ];
    const { before, after } = standings(players, { a: 30, b: 25 }, { a: 20, b: 5 });
    expect(before.map(e => e.id)).toEqual(["b", "a"]);
    expect(before[0]).toMatchObject({ before: 20, roundPoints: 5, total: 25 });
    expect(after.map(e => e.id)).toEqual(["a", "b"]);
  });

  it("keeps the room order on ties", () => {
    const players = [
      { id: "a", name: "Ana" },
      { id: "b", name: "Beto" },
    ];
    expect(standings(players, {}, {}).after.map(e => e.id)).toEqual(["a", "b"]);
  });
});

describe("avatarBgClass", () => {
  it("has a class for every avatar color", () => {
    const names = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("");
    names.forEach(n => expect(avatarBgClass(n)).not.toBe("bg-play-accent"));
  });
});
