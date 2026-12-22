import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, screen } from "@testing-library/react";
import { ShowScreen } from "../components/show/ShowScreen";
import { renderWithSfx } from "./sfxTestUtils";

describe("ShowScreen", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the target, the prompt and the countdown from the given end time", () => {
    renderWithSfx(<ShowScreen target="#336699" endsAt={Date.now() + 5000} hiding={false} />);
    expect(screen.getByText("Memorizalo")).toBeInTheDocument();
    expect(screen.getByText("En unos segundos desaparece")).toBeInTheDocument();
    expect(screen.getByTestId("target-orb").style.getPropertyValue("--orb")).toBe("#336699");
    expect(screen.getByText("5")).toBeInTheDocument();
  });

  it("plays the pad when the color appears and ticks only on the last two seconds", async () => {
    const { sfx } = renderWithSfx(<ShowScreen target="#336699" endsAt={Date.now() + 5000} hiding={false} />);
    expect(sfx.play).toHaveBeenCalledWith("pad");
    await act(() => vi.advanceTimersByTimeAsync(2600));
    expect(sfx.play).not.toHaveBeenCalledWith("tick");
    await act(() => vi.advanceTimersByTimeAsync(1000)); // 2 left
    expect(sfx.play).toHaveBeenCalledWith("tick");
    await act(() => vi.advanceTimersByTimeAsync(1000)); // 1 left
    expect(vi.mocked(sfx.play).mock.calls.filter(([n]) => n === "tick")).toHaveLength(2);
  });

  it("dissolves the orb while hiding", () => {
    renderWithSfx(<ShowScreen target="#336699" endsAt={Date.now()} hiding />);
    expect(screen.getByTestId("target-orb").className).toContain("animate-cc-orb-out");
  });

  it("doesn't replay the entrance or the pad when coming back to a hidden tab", () => {
    const visibility = vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    const { sfx } = renderWithSfx(<ShowScreen target="#336699" endsAt={Date.now() + 5000} hiding={false} />);
    expect(sfx.play).not.toHaveBeenCalled();
    expect(screen.getByTestId("target-orb").className).not.toContain("animate-cc-orb-in");
    visibility.mockRestore();
  });
});
