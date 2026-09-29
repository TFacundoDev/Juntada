import { describe, expect, it } from "vitest";
import { fakeAudioContext } from "../../../test/fakeAudioContext";
import { playSfx, type SfxName } from "../utils/sfx";

const ALL: SfxName[] = ["thump", "bang", "click", "rack", "clink", "saw", "lens", "puff", "pop", "load"];

describe("playSfx", () => {
  it.each(ALL)("%s schedules sound that reaches the speakers", name => {
    const { ctx, started, connectedToDestination } = fakeAudioContext();
    expect(() => playSfx(ctx, name)).not.toThrow();
    expect(started.length).toBeGreaterThan(0);
    expect(connectedToDestination.length).toBeGreaterThan(0);
  });

  it("delays are relative to the context's current time", () => {
    const { ctx, started } = fakeAudioContext();
    playSfx(ctx, "click", 0.5);
    expect(started).toEqual([10.5]);
  });
});
