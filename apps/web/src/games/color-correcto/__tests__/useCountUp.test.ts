import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useCountUp } from "../hooks/useCountUp";

describe("useCountUp", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts from the shown value to the new target, easing out", () => {
    const onStep = vi.fn();
    const { result, rerender } = renderHook(({ t }) => useCountUp(t, 1000, onStep), { initialProps: { t: 0 } });
    expect(result.current).toBe(0);
    rerender({ t: 10 });
    act(() => {
      vi.advanceTimersByTime(500);
    });
    // Ease-out cubic: past the halfway point at half the time.
    expect(result.current).toBeGreaterThan(5);
    expect(result.current).toBeLessThan(10);
    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(result.current).toBe(10);
    expect(onStep).toHaveBeenCalled();
  });

  it("jumps straight to the target with no duration", () => {
    const { result, rerender } = renderHook(({ t }) => useCountUp(t, 0), { initialProps: { t: 1 } });
    rerender({ t: 7.5 });
    expect(result.current).toBe(7.5);
  });
});
