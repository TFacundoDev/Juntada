import { describe, expect, it } from "vitest";
import { buildReviewCategories, nextVote, swipeStep, unvotedCount, unvotedNote } from "../utils/review";

const cat = { id: "pais", label: "País", icon: "🌎" };

function build(
  answers: Record<string, Record<string, string>>,
  marks: Record<string, Record<string, Record<string, boolean>>> = {},
  meId = "a",
) {
  return buildReviewCategories({ categories: [cat], answers, marks, letter: "P", order: ["c", "a", "b"], meId });
}

describe("buildReviewCategories", () => {
  it("keeps the shuffled order and skips blank answers", () => {
    const [c] = build({ a: { pais: "Perú" }, b: { pais: "  " }, c: { pais: "Paraguay" } });
    expect(c.rows.map(r => r.playerId)).toEqual(["c", "a"]);
    expect(c.rows.find(r => r.playerId === "a")?.mine).toBe(true);
  });

  it("drops a category nobody answered", () => {
    expect(build({ a: { otra: "x" } })).toEqual([]);
  });

  it("shows the stamp once there's a vote, or right away for a wrong letter", () => {
    const [c] = build({ a: { pais: "Perú" }, b: { pais: "Chile" } }, { a: { pais: { b: true } } });
    const byId = Object.fromEntries(c.rows.map(r => [r.playerId, r]));
    expect(byId.a.stampVisible).toBe(true);
    expect(byId.b.stampVisible).toBe(true);
    expect(byId.b).toMatchObject({ wrongLetter: true, valid: false });
  });

  it("uses the scoring package's verdict (a tie rejects)", () => {
    const [c] = build({ a: { pais: "Perú" }, b: { pais: "Paraguay" } }, { a: { pais: { b: true, c: false } } });
    expect(c.rows.find(r => r.playerId === "a")?.valid).toBe(false);
  });

  it("marks '¡única!' only once every word has a vote", () => {
    const answers = { a: { pais: "Perú" }, b: { pais: "Chile" } };
    const [early] = build(answers, { a: { pais: { b: true } } });
    expect(early.rows.find(r => r.playerId === "a")?.unique).toBe(false);
    const [done] = build(answers, { a: { pais: { b: true } }, b: { pais: { a: false } } });
    expect(done.rows.find(r => r.playerId === "a")?.unique).toBe(true);
  });

  it("flags repeated words and keeps my own vote", () => {
    const [c] = build({ a: { pais: "Perú" }, b: { pais: "peru" } }, { b: { pais: { a: false, c: true } } });
    const b = c.rows.find(r => r.playerId === "b")!;
    // Like the server: repeats are counted before votes, so a stays "repetida" even with b's copy rejected.
    expect(c.rows.find(r => r.playerId === "a")?.duplicate).toBe(true);
    expect(b.myVote).toBe(false);
    expect(b.votes).toEqual([
      { voterId: "a", valid: false },
      { voterId: "c", valid: true },
    ]);
  });
});

describe("unvoted words", () => {
  it("counts them and words the note in singular or plural", () => {
    const cats = build({ a: { pais: "Perú" }, b: { pais: "Paraguay" } }, { a: { pais: { b: true } } });
    expect(unvotedCount(cats)).toBe(1);
    expect(unvotedNote(1)).toBe("1 palabra sin votos: cuentan como válidas");
    expect(unvotedNote(3)).toBe("3 palabras sin votos: cuentan como válidas");
    expect(unvotedNote(0)).toBe("");
  });
});

describe("voting and paging", () => {
  it("tapping the chosen vote again withdraws it", () => {
    expect(nextVote(true, true)).toBeNull();
    expect(nextVote(true, false)).toBe(false);
    expect(nextVote(undefined, true)).toBe(true);
  });

  it("a swipe of more than 60px changes category", () => {
    expect(swipeStep(-61)).toBe(1);
    expect(swipeStep(61)).toBe(-1);
    expect(swipeStep(60)).toBe(0);
  });
});
