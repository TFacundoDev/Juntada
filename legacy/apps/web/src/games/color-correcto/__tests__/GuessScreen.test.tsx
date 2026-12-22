import { describe, expect, it, vi } from "vitest";
import { fireEvent, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { GuessScreen } from "../components/guess/GuessScreen";
import { renderWithSfx } from "./sfxTestUtils";

const base = { value: { h: 200, s: 60, l: 50 }, onChange: vi.fn(), submitted: false, onConfirm: vi.fn(), endsAt: null };

describe("GuessScreen", () => {
  it("names the color being built and shows its hex", () => {
    renderWithSfx(<GuessScreen {...base} />);
    expect(screen.getByText("celeste")).toBeInTheDocument();
    expect(screen.getByText("#3399CC")).toBeInTheDocument();
  });

  it("labels each slider and reads out its value with the color name", () => {
    renderWithSfx(<GuessScreen {...base} />);
    const hue = screen.getByRole("slider", { name: /Tono/ });
    expect(hue).toHaveAttribute("aria-valuetext", "200°, celeste");
    expect(screen.getByRole("slider", { name: /Saturación/ })).toHaveAttribute("aria-valuetext", "60%, celeste");
    expect(screen.getByRole("slider", { name: /Brillo/ })).toHaveValue("50");
  });

  it("only shows the clock when the round has a time limit", () => {
    const { rerender } = renderWithSfx(<GuessScreen {...base} />);
    expect(screen.queryByRole("timer")).not.toBeInTheDocument();
    rerender(<GuessScreen {...base} endsAt={Date.now() + 4000} />);
    expect(screen.getByRole("timer").className).toContain("bg-cc-urgent");
  });

  it("confirms with sound, vibration and a locked panel", async () => {
    const onConfirm = vi.fn();
    const { sfx, rerender } = renderWithSfx(<GuessScreen {...base} onConfirm={onConfirm} />);
    await userEvent.click(screen.getByRole("button", { name: "Es este" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
    expect(sfx.play).toHaveBeenCalledWith("confirm");
    expect(sfx.vibrate).toHaveBeenCalledWith(20);

    rerender(<GuessScreen {...base} onConfirm={onConfirm} submitted />);
    expect(screen.getByRole("button", { name: "Listo · esperando al resto" })).toBeDisabled();
    screen.getAllByRole("slider").forEach(s => expect(s).toBeDisabled());
  });

  it("hums while dragging and buzzes every 15° of hue", () => {
    const onChange = vi.fn();
    const { sfx } = renderWithSfx(<GuessScreen {...base} onChange={onChange} />);
    const hue = screen.getByRole("slider", { name: /Tono/ });
    fireEvent.pointerDown(hue);
    expect(sfx.droneStart).toHaveBeenCalled();
    fireEvent.change(hue, { target: { value: "210" } });
    expect(onChange).toHaveBeenLastCalledWith({ h: 210, s: 60, l: 50 });
    expect(sfx.droneUpdate).toHaveBeenLastCalledWith({ h: 210, s: 60, l: 50 });
    expect(sfx.vibrate).not.toHaveBeenCalled();
    fireEvent.change(hue, { target: { value: "215" } });
    expect(sfx.vibrate).toHaveBeenCalledWith(4);
    fireEvent.pointerUp(hue);
    expect(sfx.droneStop).toHaveBeenCalled();
  });

  it("marks rivals that already confirmed and pops when one does", () => {
    const rivals = [
      { id: "a", name: "Ana", done: true },
      { id: "b", name: "Beto", done: false },
    ];
    const { sfx, rerender } = renderWithSfx(<GuessScreen {...base} rivals={rivals} />);
    expect(screen.getAllByLabelText("ya eligió")).toHaveLength(1);
    // Already done on arrival (reconnect): no celebration.
    expect(sfx.play).not.toHaveBeenCalledWith("pop");

    rerender(<GuessScreen {...base} rivals={[rivals[0], { ...rivals[1], done: true }]} />);
    expect(screen.getAllByLabelText("ya eligió")).toHaveLength(2);
    expect(sfx.play).toHaveBeenCalledWith("pop");
    expect(screen.getByText("Beto").closest("li")?.className).toContain("animate-cc-chip-pop");
  });

  it("renders player names as plain text", () => {
    renderWithSfx(<GuessScreen {...base} rivals={[{ id: "x", name: "<img src=x onerror=alert(1)>", done: false }]} />);
    expect(screen.getByText("<img src=x onerror=alert(1)>")).toBeInTheDocument();
    expect(document.querySelector("img")).toBeNull();
  });
});
