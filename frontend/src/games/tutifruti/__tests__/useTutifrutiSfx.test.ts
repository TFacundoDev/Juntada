import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useTutifrutiSfx } from "../hooks/useTutifrutiSfx";

const started = vi.fn();

// Just enough of a running AudioContext for one oscillator-based sound.
class FakeAudioContext {
  state = "running";
  currentTime = 0;
  destination = {};
  resume = vi.fn(async () => {});
  close = vi.fn(async () => {});
  createOscillator = () => ({ type: "", frequency: { value: 0 }, connect: (t: unknown) => t, start: started, stop: vi.fn() });
  createGain = () => ({ gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() }, connect: (t: unknown) => t });
}

describe("useTutifrutiSfx", () => {
  beforeEach(() => {
    localStorage.clear();
    started.mockClear();
    vi.stubGlobal("AudioContext", FakeAudioContext);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("plays a named sound", () => {
    const { result } = renderHook(() => useTutifrutiSfx());
    result.current.play("beat");
    expect(started).toHaveBeenCalledTimes(1);
  });

  it("stays silent while muted and remembers it under Tutifruti's own key", () => {
    const { result } = renderHook(() => useTutifrutiSfx());
    act(() => result.current.toggleMuted());
    expect(result.current.muted).toBe(true);
    expect(localStorage.getItem("impostorgame:tutifruti:muted")).toBe("1");
    result.current.play("beat");
    expect(started).not.toHaveBeenCalled();
  });

  it("keeps the same object between renders while the mute doesn't change", () => {
    const { result, rerender } = renderHook(() => useTutifrutiSfx());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});
