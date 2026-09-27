import { afterEach, describe, expect, it, vi } from "vitest";
import { cylinderGeometry, decelerationEnd, easeOutQuart, frontIndex, letterOpacity, spinEndRotation, tickPitch } from "../utils/cylinder";
import { BURST_COUNT, buildRevealBurst } from "../utils/revealBurst";
import { lettersFromHistory } from "../utils/usedLetters";
import { markDrawn, wasDrawn } from "../utils/drawMemory";

const N = 27;

describe("cylinder", () => {
  it("uses the phone size below the computer breakpoint and the computer size from there", () => {
    expect(cylinderGeometry(967, N)).toMatchObject({ cellWidth: 66, fontSize: 58, cellHeight: 90 });
    expect(cylinderGeometry(968, N)).toMatchObject({ cellWidth: 90, fontSize: 80, cellHeight: 124 });
  });

  it("sizes the radius so the cells close the circle", () => {
    expect(cylinderGeometry(390, 26).radius).toBe(Math.round(66 / (2 * Math.tan(Math.PI / 26))));
  });

  it("knows which letter faces front", () => {
    const step = 360 / N;
    expect(frontIndex(0, N)).toBe(0);
    expect(frontIndex(-3 * step, N)).toBe(3);
    expect(frontIndex(-3 * step - 360 * 4, N)).toBe(3);
  });

  it("fades the letters towards the sides", () => {
    expect(letterOpacity(0, 0, N)).toBeCloseTo(1);
    expect(letterOpacity(Math.round(N / 2), 0, N)).toBeCloseTo(0.06);
  });

  it("ends at least four turns away with the target in front", () => {
    const end = spinEndRotation(5, N);
    expect(frontIndex(end, N)).toBe(5);
    expect(end).toBeLessThanOrEqual(-360 * 4);
  });

  it("decelerates fast then slow and raises the tick's pitch", () => {
    expect(easeOutQuart(0)).toBe(0);
    expect(easeOutQuart(1)).toBe(1);
    expect(easeOutQuart(0.5)).toBeCloseTo(0.9375);
    expect(tickPitch(0)).toBeCloseTo(0.8);
    expect(tickPitch(1)).toBeCloseTo(1.4);
  });

  it("brakes from a loop onto the target without going backwards", () => {
    const end = decelerationEnd(-1000, -0.5, 7, N);
    expect(frontIndex(end, N)).toBe(7);
    expect(end).toBeLessThanOrEqual(-1000 - (0.5 * 3800) / 4);
  });
});

describe("buildRevealBurst", () => {
  it("throws 14 letters 110-170px away, turning up to 90°", () => {
    const burst = buildRevealBurst(["M", "P"]);
    expect(burst).toHaveLength(BURST_COUNT);
    burst.forEach(b => {
      const d = Math.hypot(b.dx, b.dy);
      expect(d).toBeGreaterThanOrEqual(110);
      expect(d).toBeLessThanOrEqual(170);
      expect(Math.abs(b.rotate)).toBeLessThanOrEqual(90);
    });
  });
});

describe("lettersFromHistory", () => {
  it("reads the letter of each played round and skips anything else", () => {
    expect(lettersFromHistory([{ letter: "M" }, null, { word: "x" }, { letter: "P" }])).toEqual(["M", "P"]);
  });
});

describe("drawMemory", () => {
  afterEach(() => {
    sessionStorage.clear();
    vi.restoreAllMocks();
  });

  it("remembers per room and round that the spin already played", () => {
    expect(wasDrawn("ABCD", 1)).toBe(false);
    markDrawn("ABCD", 1);
    expect(wasDrawn("ABCD", 1)).toBe(true);
    expect(wasDrawn("ABCD", 2)).toBe(false);
  });

  it("degrades to 'not drawn' when storage fails", () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    expect(wasDrawn("ABCD", 1)).toBe(false);
    expect(() => markDrawn("ABCD", 1)).not.toThrow();
  });
});
