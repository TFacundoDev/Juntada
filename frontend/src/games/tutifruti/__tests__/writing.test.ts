import { describe, expect, it } from "vitest";
import { bastaButtonLabel, filledCount, isRivalDone, letterVerdict, rivalStatus, slamText } from "../utils/writing";

describe("filledCount", () => {
  it("counts categories with text, ignoring blanks and unknown ids", () => {
    expect(filledCount({ a: "Mono", b: "  ", c: "Mesa", z: "x" }, ["a", "b", "c"])).toBe(2);
  });
});

describe("letterVerdict", () => {
  it("is empty for a blank field", () => {
    expect(letterVerdict("   ", "M")).toBeNull();
  });
  it("checks the letter with the shared normalization (accents, ñ)", () => {
    expect(letterVerdict("México", "M")).toBe("ok");
    expect(letterVerdict("árbol", "A")).toBe("ok");
    expect(letterVerdict("Ñandú", "N")).toBe("bad");
    expect(letterVerdict("Pera", "M")).toBe("bad");
  });
});

describe("rivals", () => {
  it("are done when they filled everything, or marked 'Ya terminé' in timer mode", () => {
    expect(isRivalDone(6, 6, false, "basta")).toBe(true);
    expect(isRivalDone(3, 6, true, "basta")).toBe(false);
    expect(isRivalDone(3, 6, true, "timer")).toBe(true);
  });
  it("show k/N or 'listo ✓'", () => {
    expect(rivalStatus(2, 6, false)).toBe("2/6");
    expect(rivalStatus(6, 6, true)).toBe("listo ✓");
  });
});

describe("bastaButtonLabel", () => {
  it("asks to fill all N until they are", () => {
    expect(bastaButtonLabel(3, 5)).toBe("Completá las 5 para cantar ¡Basta!");
    expect(bastaButtonLabel(5, 5)).toBe("¡BASTA!");
  });
  it("uses the singular with a single category", () => {
    expect(bastaButtonLabel(0, 1)).toBe("Completá la categoría para cantar ¡Basta!");
  });
});

describe("slamText", () => {
  it("names who called ¡Basta!", () => {
    expect(slamText({ bastaBy: "p1", meId: "p1", bastaName: "Ana", allReady: false })).toEqual({ big: "¡BASTA!", sub: "Lo cantaste vos" });
    expect(slamText({ bastaBy: "p2", meId: "p1", bastaName: "Beto", allReady: false })).toEqual({ big: "¡BASTA!", sub: "Lo cantó Beto" });
  });
  it("tells the clock ran out, or that everyone finished", () => {
    expect(slamText({ bastaBy: null, meId: "p1", bastaName: undefined, allReady: false })).toEqual({
      big: "¡TIEMPO!",
      sub: "Se terminó el reloj",
    });
    expect(slamText({ bastaBy: null, meId: "p1", bastaName: undefined, allReady: true })).toEqual({
      big: "¡LISTOS!",
      sub: "Terminaron todos",
    });
  });
});
