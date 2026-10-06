import { describe, test, expect } from "vitest";
import type { TutifrutiRoundState } from "../types/roundView";
import {
  hasTopTie,
  isTiebreakSpectator,
  listNames,
  playingPlayers,
  tiebreakStandings,
  tiebreakStillTied,
  tiebreakWinnerId,
  tiedPlayerControlsLetter,
} from "../utils/tiebreak";

const round = (tiebreak?: TutifrutiRoundState["tiebreak"]): TutifrutiRoundState => ({
  letter: "A",
  rerollsUsed: 0,
  categories: [],
  endMode: "basta",
  timerEnd: null,
  isFinalRound: true,
  roundNumber: 2,
  totalRounds: 1,
  tiebreak,
});

const players = [
  { id: "p1", name: "Ana" },
  { id: "p2", name: "Beto" },
  { id: "p3", name: "Caro" },
];

describe("listNames", () => {
  test("une los nombres en castellano", () => {
    expect(listNames([])).toBe("");
    expect(listNames(["Ana"])).toBe("Ana");
    expect(listNames(["Ana", "Beto"])).toBe("Ana y Beto");
    expect(listNames(["Ana", "Beto", "Caro"])).toBe("Ana, Beto y Caro");
  });
});

describe("isTiebreakSpectator", () => {
  test("solo mira quien no está entre los empatados", () => {
    const r = round({ playerIds: ["p1", "p2"], attempt: 1 });
    expect(isTiebreakSpectator(r, "p3")).toBe(true);
    expect(isTiebreakSpectator(r, "p1")).toBe(false);
  });

  test("en una ronda común nadie mira", () => {
    expect(isTiebreakSpectator(round(), "p3")).toBe(false);
    expect(isTiebreakSpectator(round(null), "p3")).toBe(false);
  });

  test("sin saber quién soy no se asume espectador", () => {
    expect(isTiebreakSpectator(round({ playerIds: ["p1"], attempt: 1 }), undefined)).toBe(false);
  });
});

describe("playingPlayers", () => {
  test("en un desempate devuelve solo a los empatados, en el orden de la sala", () => {
    expect(playingPlayers(players, round({ playerIds: ["p3", "p1"], attempt: 1 })).map(p => p.id)).toEqual(["p1", "p3"]);
  });

  test("en una ronda común devuelve a todos", () => {
    expect(playingPlayers(players, round())).toHaveLength(3);
  });
});

describe("tiebreakWinnerId / tiebreakStillTied", () => {
  test("hay ganador único solo con un ganador", () => {
    expect(tiebreakWinnerId(round({ playerIds: ["p1", "p2"], attempt: 1, winnerIds: ["p2"] }))).toBe("p2");
    expect(tiebreakWinnerId(round({ playerIds: ["p1", "p2"], attempt: 1, winnerIds: ["p1", "p2"] }))).toBeNull();
    expect(tiebreakWinnerId(round({ playerIds: ["p1", "p2"], attempt: 1 }))).toBeNull();
    expect(tiebreakWinnerId(round())).toBeNull();
  });

  test("siguen empatados cuando ganaron dos o más", () => {
    expect(tiebreakStillTied(round({ playerIds: ["p1", "p2"], attempt: 1, winnerIds: ["p1", "p2"] }))).toBe(true);
    expect(tiebreakStillTied(round({ playerIds: ["p1", "p2"], attempt: 1, winnerIds: ["p1"] }))).toBe(false);
    expect(tiebreakStillTied(round())).toBe(false);
  });
});

describe("hasTopTie", () => {
  test("detecta dos o más con el puntaje más alto", () => {
    expect(hasTopTie([{ total: 10 }, { total: 10 }, { total: 4 }])).toBe(true);
    expect(hasTopTie([{ total: 10 }, { total: 4 }, { total: 4 }])).toBe(false);
    expect(hasTopTie([{ total: 0 }, { total: 0 }])).toBe(true);
    expect(hasTopTie([{ total: 7 }])).toBe(false);
    expect(hasTopTie([])).toBe(false);
  });
});

describe("tiebreakStandings", () => {
  test("lista solo a los empatados, con los puntos de la ronda extra y sin sumar nada al total previo", () => {
    const { before, after } = tiebreakStandings(players, ["p1", "p3"], { p1: 5, p2: 99, p3: 20 });
    expect(after.map(e => [e.id, e.total, e.roundPoints])).toEqual([
      ["p3", 20, 20],
      ["p1", 5, 5],
    ]);
    expect(before.every(e => e.before === 0)).toBe(true);
    expect(after.some(e => e.id === "p2")).toBe(false);
  });
});

describe("tiedPlayerControlsLetter", () => {
  test("un empatado controla la letra solo si el anfitrión no empató", () => {
    expect(tiedPlayerControlsLetter(round({ playerIds: ["p2", "p3"], attempt: 1 }), "p1", "p2")).toBe(true);
    expect(tiedPlayerControlsLetter(round({ playerIds: ["p1", "p2"], attempt: 1 }), "p1", "p2")).toBe(false);
    expect(tiedPlayerControlsLetter(round({ playerIds: ["p2", "p3"], attempt: 1 }), "p1", "p4")).toBe(false);
    expect(tiedPlayerControlsLetter(round(), "p1", "p2")).toBe(false);
  });
});
