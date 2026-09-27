import { describe, expect, it } from "vitest";
import { LETTERS } from "@juntada/tutifruti-data";
import { BACKDROP_LETTER_COUNT, buildBackdropLetters } from "../utils/backdropLetters";

describe("buildBackdropLetters", () => {
  it("builds 18 letters taken from the game's alphabet", () => {
    const letters = buildBackdropLetters(LETTERS);
    expect(letters).toHaveLength(BACKDROP_LETTER_COUNT);
    expect(BACKDROP_LETTER_COUNT).toBe(18);
    letters.forEach(l => expect(LETTERS).toContain(l.letter));
  });

  it("uses the lower end of every range of the reference", () => {
    const [first] = buildBackdropLetters(["M"], () => 0);
    expect(first).toEqual({
      letter: "M",
      left: -5,
      top: 10,
      fontSize: 30,
      rotateFrom: -30,
      rotateTo: -60,
      durationSeconds: 40,
      delaySeconds: -0,
    });
  });

  it("stays inside the upper end of every range of the reference", () => {
    const [last] = buildBackdropLetters(["A", "B"], () => 0.999999);
    expect(last.letter).toBe("B");
    expect(last.left).toBeLessThan(95);
    expect(last.top).toBeLessThan(120);
    expect(last.fontSize).toBeLessThan(110);
    expect(last.rotateFrom).toBeLessThan(30);
    expect(last.rotateTo).toBeLessThan(60);
    expect(last.durationSeconds).toBeLessThan(90);
    expect(last.delaySeconds).toBeGreaterThan(-60);
  });
});
