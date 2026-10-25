import { describe, test, expect, vi, afterEach } from "vitest";
import { useState } from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { DialogFrame } from "../../../components/dialogs/DialogFrame";

// jsdom nunca calcula layout (`offsetParent` siempre `null`) — mismo stub que DialogFrame.test.
Object.defineProperty(HTMLElement.prototype, "offsetParent", {
  configurable: true,
  get() {
    return this.parentElement;
  },
});

afterEach(() => {
  cleanup();
});

describe("useModalDialog (via DialogFrame)", () => {
  test("parent and child mounted together: one Escape closes only the child", () => {
    const onCloseParent = vi.fn();
    function Nested() {
      const [childOpen, setChildOpen] = useState(true);
      return (
        <DialogFrame onClose={onCloseParent}>
          <p>padre</p>
          {childOpen && (
            <DialogFrame onClose={() => setChildOpen(false)}>
              <p>hijo</p>
            </DialogFrame>
          )}
        </DialogFrame>
      );
    }
    render(<Nested />);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByText("hijo")).not.toBeInTheDocument();
    expect(screen.getByText("padre")).toBeInTheDocument();
    expect(onCloseParent).not.toHaveBeenCalled();
  });

  test("a dialog that replaces another in the same commit restores focus to the original trigger", () => {
    function Flow() {
      const [step, setStep] = useState<"none" | "sheet" | "modal">("none");
      return (
        <>
          <button onClick={() => setStep("sheet")}>abrir</button>
          {step === "sheet" && (
            <DialogFrame onClose={() => setStep("none")}>
              <button onClick={() => setStep("modal")}>usar ítem</button>
            </DialogFrame>
          )}
          {step === "modal" && (
            <DialogFrame onClose={() => setStep("none")}>
              <button onClick={() => setStep("none")}>cancelar</button>
            </DialogFrame>
          )}
        </>
      );
    }
    render(<Flow />);
    const trigger = screen.getByRole("button", { name: "abrir" });
    trigger.focus();
    fireEvent.click(trigger);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "usar ítem" }));

    // El botón del primer diálogo (foco al abrir el segundo) se desmonta en el mismo commit.
    fireEvent.click(screen.getByRole("button", { name: "usar ítem" }));
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "cancelar" }));

    fireEvent.click(screen.getByRole("button", { name: "cancelar" }));
    expect(document.activeElement).toBe(trigger);
  });
});
