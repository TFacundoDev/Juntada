import { describe, expect, it } from "vitest";
import { matchWinner, maxImpostors } from "./index";

describe("maxImpostors", () => {
  it("keeps impostors a strict minority", () => {
    expect(maxImpostors(3)).toBe(1);
    expect(maxImpostors(5)).toBe(2);
    expect(maxImpostors(8)).toBe(3);
  });

  it("never returns less than 1", () => {
    expect(maxImpostors(1)).toBe(1);
    expect(maxImpostors(2)).toBe(1);
  });
});

describe("matchWinner", () => {
  it("returns 'innocents' once every impostor is eliminated", () => {
    expect(matchWinner(["a"], ["b", "c", "d"])).toBe("innocents");
  });

  it("returns 'impostors' once they can no longer be outvoted", () => {
    expect(matchWinner(["a", "b"], ["a", "b", "d"])).toBe("impostors");
  });

  it("returns null while the match is still undecided", () => {
    expect(matchWinner(["a"], ["a", "b", "c", "d"])).toBeNull();
  });

  it("an eliminated player who later leaves the room isn't subtracted twice", () => {
    // 5 players, "b" (innocent) voted out and then kicked from the room, "c"
    // voted out next: a vs d+e is still undecided, not an impostor win.
    const stillPlaying = ["a", "d", "e"];
    expect(matchWinner(["a"], stillPlaying)).toBeNull();
  });

  it("works with numeric ids too (local mode)", () => {
    expect(matchWinner([0], [0, 1])).toBe("impostors");
    expect(matchWinner([0], [1, 2])).toBe("innocents");
  });
});
