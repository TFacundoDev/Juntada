import { describe, expect, it } from "vitest";
import {
  byScoreDesc,
  cycleFocus,
  dropOrder,
  guessersOf,
  initialFocus,
  swipeDirection,
  tableOrder,
  verdictLine,
  verdictVibration,
  viewerLabels,
} from "../utils/result";
import { revealTimeline } from "../utils/revealTimeline";
import type { ResultPlayer } from "../types/result";

const p = (id: string, score: number | null, before = 0): ResultPlayer => ({
  id,
  name: id.toUpperCase(),
  guess: score == null ? null : "#123456",
  score,
  before,
  after: before + (score ?? 0),
});

const players = [p("a", 5, 10), p("b", 9, 2), p("c", null, 12), p("d", 7, 0)];

describe("result ordering", () => {
  it("leaves players without a guess out of the viewer and the wheel", () => {
    expect(guessersOf(players).map(g => g.id)).toEqual(["a", "b", "d"]);
  });

  it("sorts the viewer chips best first and the wheel drops worst first", () => {
    const g = guessersOf(players);
    expect(byScoreDesc(g).map(x => x.id)).toEqual(["b", "d", "a"]);
    expect(dropOrder(g).map(x => x.id)).toEqual(["a", "d", "b"]);
  });

  it("orders the table by the old total, then by the new one", () => {
    expect(tableOrder(players, "before").map(x => x.id)).toEqual(["c", "a", "b", "d"]);
    expect(tableOrder(players, "after").map(x => x.id)).toEqual(["a", "c", "b", "d"]);
  });
});

describe("viewer focus", () => {
  const g = guessersOf(players);

  it("starts on me when I guessed, otherwise on the round's best", () => {
    expect(initialFocus(g, "a")).toBe("a");
    expect(initialFocus(g, "c")).toBe("b");
    expect(initialFocus(g, null)).toBe("b");
    expect(initialFocus([], null)).toBeNull();
  });

  it("cycles with the arrows and wraps around", () => {
    expect(cycleFocus(["x", "y", "z"], "z", 1)).toBe("x");
    expect(cycleFocus(["x", "y", "z"], "x", -1)).toBe("z");
    expect(cycleFocus([], "x", 1)).toBeNull();
  });

  it("only swipes past 40px (left = next)", () => {
    expect(swipeDirection(-40)).toBe(0);
    expect(swipeDirection(-41)).toBe(1);
    expect(swipeDirection(41)).toBe(-1);
  });
});

describe("result texts", () => {
  it("prefixes the verdict with the name when it isn't mine", () => {
    expect(verdictLine(9.7, null)).toBe("Ojo de halcón");
    expect(verdictLine(8.1, "Ana")).toBe("Ana: Muy cerca");
  });

  it("labels the viewer", () => {
    expect(viewerLabels(null)).toEqual({ half: "Vos", watching: null });
    expect(viewerLabels("Ana")).toEqual({ half: "Ana", watching: "Estás viendo el color de Ana" });
  });

  it("vibrates longer for a great score", () => {
    expect(verdictVibration(9)).toEqual([30, 40, 80]);
    expect(verdictVibration(8.99)).toBe(20);
  });
});

describe("revealTimeline", () => {
  it("follows the reference's order and timing", () => {
    const t = revealTimeline(3, false);
    expect(t.sweepAt).toBe(300);
    expect(t.scoreAt).toBe(950);
    expect(t.verdictAt).toBe(2250);
    expect(t.dotsAt).toEqual([3250, 3570, 3890]);
    expect(t.tableAt).toBe(4510);
    expect(t.reorderAt).toBe(5310);
    expect(t.doneAt).toBe(5610);
  });

  it("shortens the animations (not the counts) with reduced motion", () => {
    const t = revealTimeline(3, true);
    expect(t.scoreAt - t.sweepAt).toBe(1);
    expect(t.verdictAt - t.scoreAt).toBe(1300);
    expect(t.dotsAt[1] - t.dotsAt[0]).toBe(30);
  });
});
