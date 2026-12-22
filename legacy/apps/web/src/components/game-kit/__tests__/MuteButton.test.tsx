import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { MuteButton } from "../MuteButton";

describe("MuteButton", () => {
  it("offers to mute while sound is on", () => {
    render(<MuteButton muted={false} onToggle={() => {}} />);
    const button = screen.getByRole("button", { name: "Silenciar sonido" });
    expect(button.getAttribute("aria-pressed")).toBe("false");
  });

  it("offers to unmute while muted, and toggles on click", () => {
    const onToggle = vi.fn();
    render(<MuteButton muted onToggle={onToggle} />);
    const button = screen.getByRole("button", { name: "Activar sonido" });
    expect(button.getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(button);
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
