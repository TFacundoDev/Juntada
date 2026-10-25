import { describe, test, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { RoomEntryModal } from "../RoomEntryModal";
import { GroupEntryModal } from "../GroupEntryModal";
import { DialogFrame } from "../../../../components/dialogs/DialogFrame";

// jsdom nunca calcula layout (`offsetParent` siempre `null`), y el filtro de
// focusables visibles de useModalDialog lo usa — mismo stub que DialogFrame.test.
Object.defineProperty(HTMLElement.prototype, "offsetParent", {
  configurable: true,
  get() {
    return this.parentElement;
  },
});

afterEach(() => {
  cleanup();
});

describe.each([
  ["RoomEntryModal", RoomEntryModal],
  ["GroupEntryModal", GroupEntryModal],
] as const)("%s", (_name, Modal) => {
  test("is a modal dialog labelled by its title", () => {
    render(
      <Modal onClose={vi.fn()} titleId="entry-title">
        <h2 id="entry-title">Jugar online</h2>
        <input aria-label="Código" />
      </Modal>,
    );
    const dialog = screen.getByRole("dialog", { name: "Jugar online" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
  });

  test("Escape calls onClose", () => {
    const onClose = vi.fn();
    render(
      <Modal onClose={onClose}>
        <p>contenido</p>
      </Modal>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  test("moves focus inside on open and gives it back on close", () => {
    const trigger = document.createElement("button");
    document.body.appendChild(trigger);
    trigger.focus();

    const { unmount } = render(
      <Modal onClose={vi.fn()}>
        <p>contenido</p>
      </Modal>,
    );
    expect(screen.getByRole("dialog").contains(document.activeElement)).toBe(true);

    unmount();
    expect(document.activeElement).toBe(trigger);
    trigger.remove();
  });

  test("Escape on a dialog opened on top closes only that one", () => {
    const onCloseModal = vi.fn();
    const onCloseInner = vi.fn();
    render(
      <Modal onClose={onCloseModal}>
        <DialogFrame onClose={onCloseInner}>
          <button>escáner</button>
        </DialogFrame>
      </Modal>,
    );
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCloseInner).toHaveBeenCalledTimes(1);
    expect(onCloseModal).not.toHaveBeenCalled();
  });
});
