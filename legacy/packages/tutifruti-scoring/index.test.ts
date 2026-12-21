import { describe, expect, it } from "vitest";
import { scoreCategory, type CategoryScoringInput } from "./index";

const ids = ["a", "b", "c"];

function score(words: CategoryScoringInput["words"], marks: CategoryScoringInput["marks"] = {}, letter = "M") {
  return scoreCategory({ participantIds: ids, words, marks, letter });
}

describe("scoreCategory", () => {
  it("counts a word with no votes as valid", () => {
    const r = score({ a: "Mango", b: "Mesa" });
    expect(r.a).toMatchObject({ valid: true, ticks: 0, crosses: 0, points: 10 });
  });

  it("rejects a word on a tie", () => {
    const r = score({ a: "Mango", b: "Mesa" }, { a: { b: true, c: false } });
    expect(r.a).toMatchObject({ valid: false, ticks: 1, crosses: 1, points: 0 });
  });

  it("rejects a word with a majority of crosses", () => {
    const r = score({ a: "Mango", b: "Mesa" }, { a: { a: true, b: false, c: false } });
    expect(r.a).toMatchObject({ valid: false, ticks: 1, crosses: 2, points: 0 });
  });

  it("keeps a majority of ticks valid", () => {
    const r = score({ a: "Mango", b: "Mesa" }, { a: { a: true, b: true, c: false } });
    expect(r.a).toMatchObject({ valid: true, points: 10 });
  });

  it("rejects a word with the wrong letter even if everyone ticked it", () => {
    const r = score({ a: "Pera", b: "Mesa" }, { a: { a: true, b: true, c: true } });
    expect(r.a).toMatchObject({ valid: false, wrongLetter: true, points: 0 });
  });

  it("gives 5 to a repeated valid word", () => {
    const r = score({ a: "Mango", b: "mango", c: "Mora" });
    expect(r.a).toMatchObject({ duplicate: true, points: 5 });
    expect(r.b).toMatchObject({ duplicate: true, points: 5 });
    expect(r.c).toMatchObject({ duplicate: false, points: 10 });
  });

  it("gives 20 to the only valid word of the category", () => {
    const r = score({ a: "Mango", b: "Pera" });
    expect(r.a.points).toBe(20);
    expect(r.b.points).toBe(0);
  });

  it("scores a blank answer 0 and never as a repeat", () => {
    const r = score({ a: "  ", b: "Mesa", c: "Mango" });
    expect(r.a).toEqual({ word: "", valid: false, wrongLetter: false, duplicate: false, ticks: 0, crosses: 0, points: 0 });
    expect(r.b.points).toBe(10);
  });

  it("treats accents and case as the same word", () => {
    const r = score({ a: "Perú", b: "peru", c: "Paraguay" }, {}, "P");
    expect(r.a.duplicate).toBe(true);
    expect(r.b.duplicate).toBe(true);
    expect(r.c.points).toBe(10);
  });

  it("keeps ñ distinct from n", () => {
    const r = score({ a: "Ñandú", b: "Nutria" }, {}, "N");
    expect(r.a).toMatchObject({ wrongLetter: true, points: 0 });
    expect(r.b.points).toBe(20);
    expect(score({ a: "Ñandú" }, {}, "Ñ").a.points).toBe(20);
  });

  it("leaves the other copy at 20 when a repeated word is voted down", () => {
    const r = score({ a: "Mango", b: "Mango" }, { b: { a: false } });
    expect(r.b).toMatchObject({ valid: false, points: 0 });
    expect(r.a).toMatchObject({ valid: true, duplicate: true, points: 20 });
  });
});
