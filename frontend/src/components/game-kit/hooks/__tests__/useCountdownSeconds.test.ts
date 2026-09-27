import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useCountdownSeconds } from "../useCountdownSeconds";

describe("useCountdownSeconds", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-01-01T00:00:00Z"));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("counts down from the server's end timestamp", () => {
    const end = Date.now() + 10_000;
    const { result } = renderHook(() => useCountdownSeconds(end));
    expect(result.current.secs).toBe(10);
    act(() => {
      vi.advanceTimersByTime(3_000);
    });
    expect(result.current.secs).toBe(7);
  });

  it("never goes below zero", () => {
    const end = Date.now() + 1_000;
    const { result } = renderHook(() => useCountdownSeconds(end));
    act(() => {
      vi.advanceTimersByTime(5_000);
    });
    expect(result.current.secs).toBe(0);
  });

  it("stays at zero without ticking when there's no clock", () => {
    const { result } = renderHook(() => useCountdownSeconds(null));
    expect(result.current.secs).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it("starts ticking once a clock appears", () => {
    const { result, rerender } = renderHook(({ end }: { end: number | null }) => useCountdownSeconds(end), {
      initialProps: { end: null as number | null },
    });
    rerender({ end: Date.now() + 5_000 });
    expect(result.current.secs).toBe(5);
  });
});
