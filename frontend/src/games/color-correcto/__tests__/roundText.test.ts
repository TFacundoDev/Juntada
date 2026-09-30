import { describe, expect, it } from "vitest";
import { introSubtitle, roundLabel } from "../utils/roundText";

describe("roundLabel", () => {
  it("shows the total when playing a fixed number of rounds", () => {
    expect(roundLabel({ number: 2, total: 5 })).toBe("Ronda 2/5");
  });

  it("has no total in endless mode", () => {
    expect(roundLabel({ number: 7, total: null })).toBe("Ronda 7");
  });
});

describe("introSubtitle", () => {
  it("warns on the first round", () => {
    expect(introSubtitle({ number: 1, total: 3 })).toBe("Mirá bien. Se ve una sola vez.");
    expect(introSubtitle({ number: 1, total: null })).toBe("Mirá bien. Se ve una sola vez.");
  });

  it("announces the last round only when there is a total", () => {
    expect(introSubtitle({ number: 3, total: 3 })).toBe("Última. Todo se define acá.");
    expect(introSubtitle({ number: 30, total: null })).toBe("Otra vez: memorizá y recreá.");
  });

  it("uses the middle text for the rest", () => {
    expect(introSubtitle({ number: 2, total: 3 })).toBe("Otra vez: memorizá y recreá.");
  });
});
