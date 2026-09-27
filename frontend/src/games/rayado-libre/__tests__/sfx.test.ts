import { describe, expect, it } from "vitest";
import { fakeAudioContext } from "../../../test/fakeAudioContext";
import { playRayadoSfx, RAYADO_SFX_NAMES } from "../utils/sfx";

describe("playRayadoSfx", () => {
  it.each(RAYADO_SFX_NAMES)("%s schedules sound that reaches the speakers", name => {
    const { ctx, started, connectedToDestination } = fakeAudioContext();
    expect(() => playRayadoSfx(ctx, name)).not.toThrow();
    expect(started.length).toBeGreaterThan(0);
    expect(connectedToDestination.length).toBeGreaterThan(0);
  });

  it("delays are relative to the context's current time", () => {
    const { ctx, started } = fakeAudioContext();
    playRayadoSfx(ctx, "beat", 0.5);
    expect(started).toEqual([10.5]);
  });

  it("the clock jump is a single descending sweep", () => {
    const { ctx, started } = fakeAudioContext();
    playRayadoSfx(ctx, "jump");
    expect(started).toEqual([10]);
  });
});
