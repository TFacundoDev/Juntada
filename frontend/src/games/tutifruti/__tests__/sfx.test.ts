import { describe, expect, it } from "vitest";
import { fakeAudioContext } from "../../../test/fakeAudioContext";
import { playTutifrutiSfx, TUTIFRUTI_SFX_NAMES } from "../utils/sfx";

describe("playTutifrutiSfx", () => {
  it("has the 14 sounds of the reference", () => {
    expect(TUTIFRUTI_SFX_NAMES).toHaveLength(14);
  });

  it.each(TUTIFRUTI_SFX_NAMES)("%s schedules sound that reaches the speakers", name => {
    const { ctx, started, connectedToDestination } = fakeAudioContext();
    expect(() => playTutifrutiSfx(ctx, name)).not.toThrow();
    expect(started.length).toBeGreaterThan(0);
    expect(connectedToDestination.length).toBeGreaterThan(0);
  });

  it("starts at the context's current time", () => {
    const { ctx, started } = fakeAudioContext();
    playTutifrutiSfx(ctx, "beat");
    expect(started).toEqual([10]);
  });

  it("raises the tick's pitch with the multiplier", () => {
    const low = fakeAudioContext();
    playTutifrutiSfx(low.ctx, "tick");
    const high = fakeAudioContext();
    playTutifrutiSfx(high.ctx, "tick", 1.4);
    expect(low.oscillators[0].frequency.value).toBe(900);
    expect(high.oscillators[0].frequency.value).toBeCloseTo(1260);
  });

  it("staggers the reveal chord after the low hit", () => {
    const { ctx, started } = fakeAudioContext();
    playTutifrutiSfx(ctx, "reveal");
    expect(started.map(t => +(t - 10).toFixed(2))).toEqual([0, 0.05, 0.11, 0.17, 0.23]);
  });
});
