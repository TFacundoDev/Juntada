import { describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { PrimaryButton } from "../PrimaryButton";

describe("PrimaryButton", () => {
  it("fires its action", () => {
    const onClick = vi.fn();
    render(<PrimaryButton onClick={onClick}>Otra ronda</PrimaryButton>);
    fireEvent.click(screen.getByRole("button", { name: "Otra ronda" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("can be disabled", () => {
    const onClick = vi.fn();
    render(
      <PrimaryButton onClick={onClick} disabled>
        Confirmar y empezar
      </PrimaryButton>,
    );
    const button = screen.getByRole("button", { name: "Confirmar y empezar" });
    expect(button).toBeDisabled();
    fireEvent.click(button);
    expect(onClick).not.toHaveBeenCalled();
  });

  it("uses each game's weight (800 by default, 700 for Tutifruti)", () => {
    render(
      <>
        <PrimaryButton onClick={() => {}}>A</PrimaryButton>
        <PrimaryButton onClick={() => {}} weight="bold">
          B
        </PrimaryButton>
      </>,
    );
    expect(screen.getByRole("button", { name: "A" }).className).toContain("font-extrabold");
    expect(screen.getByRole("button", { name: "B" }).className).toContain("font-bold");
  });
});
