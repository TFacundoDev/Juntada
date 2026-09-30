import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { HIDE_MS, useHideBeat } from "../hooks/useHideBeat";
import { useBefore } from "../hooks/useBefore";
import { ColorCorrectoSfxContext } from "../hooks/colorCorrectoSfxContext";
import { fakeSfx } from "./sfxTestUtils";

function setup(showing: boolean) {
  const sfx = fakeSfx();
  const wrapper = ({ children }: { children: ReactNode }) => (
    <ColorCorrectoSfxContext.Provider value={sfx}>{children}</ColorCorrectoSfxContext.Provider>
  );
  const hook = renderHook(({ s }) => useHideBeat(s), { initialProps: { s: showing }, wrapper });
  return { ...hook, sfx };
}

describe("useHideBeat", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("holds the show screen while the orb dissolves, with sound and vibration", () => {
    const { result, rerender, sfx } = setup(true);
    rerender({ s: false });
    expect(result.current).toBe(true);
    expect(sfx.play).toHaveBeenCalledWith("hide");
    expect(sfx.vibrate).toHaveBeenCalledWith(25);
    act(() => {
      vi.advanceTimersByTime(HIDE_MS);
    });
    expect(result.current).toBe(false);
  });

  it("does nothing when arriving already past the show (reconnect)", () => {
    const { result, sfx } = setup(false);
    expect(result.current).toBe(false);
    expect(sfx.play).not.toHaveBeenCalled();
  });

  it("skips the dissolve (but not the sound) with reduced motion", () => {
    vi.spyOn(window, "matchMedia").mockReturnValue({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    } as unknown as MediaQueryList);
    const { result, rerender, sfx } = setup(true);
    rerender({ s: false });
    expect(result.current).toBe(false);
    expect(sfx.play).toHaveBeenCalledWith("hide");
  });
});

describe("useBefore", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("is true until the timestamp and flips on its own", () => {
    const until = Date.now() + 1400;
    const { result } = renderHook(() => useBefore(until));
    expect(result.current).toBe(true);
    act(() => {
      vi.advanceTimersByTime(1400);
    });
    expect(result.current).toBe(false);
  });

  it("is false without a timestamp", () => {
    expect(renderHook(() => useBefore(null)).result.current).toBe(false);
  });
});
