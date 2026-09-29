import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { STAGE, useRevealSequence } from "../hooks/useRevealSequence";
import { revealTimeline } from "../utils/revealTimeline";

describe("useRevealSequence", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("goes through every stage in order, dropping one dot at a time", () => {
    const onStage = vi.fn();
    const { result } = renderHook(() => useRevealSequence(2, onStage));
    const t = revealTimeline(2, false);
    expect(result.current.stage).toBe(STAGE.seam);

    act(() => {
      vi.advanceTimersByTime(t.dotsAt[0]);
    });
    expect(result.current.stage).toBe(STAGE.wheel);
    expect(result.current.dropped).toBe(1);

    act(() => {
      vi.advanceTimersByTime(t.doneAt);
    });
    expect(result.current.stage).toBe(STAGE.done);
    expect(result.current.dropped).toBe(2);
    expect(onStage.mock.calls.map(([s]) => s)).toEqual([
      STAGE.seam,
      STAGE.sweep,
      STAGE.score,
      STAGE.verdict,
      STAGE.wheel,
      "target",
      "dot",
      "dot",
      STAGE.table,
      STAGE.reorder,
      STAGE.done,
    ]);
  });

  it("starts at the end, silently, when the result arrives on a hidden tab", () => {
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const onStage = vi.fn();
    const { result } = renderHook(() => useRevealSequence(3, onStage));
    expect(result.current).toMatchObject({ stage: STAGE.done, dropped: 3, live: false });
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(onStage).not.toHaveBeenCalled();
  });
});
