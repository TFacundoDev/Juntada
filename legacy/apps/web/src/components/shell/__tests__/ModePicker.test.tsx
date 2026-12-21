import { describe, test, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ModePicker } from "../ModePicker";

function renderPicker() {
  const onSelectMulti = vi.fn();
  const onSelectLocal = vi.fn();
  render(<ModePicker onSelectMulti={onSelectMulti} onSelectLocal={onSelectLocal} />);
  return { onSelectMulti, onSelectLocal };
}

describe("ModePicker", () => {
  test("the online and local cards are buttons that select their mode on click", async () => {
    const user = userEvent.setup();
    const { onSelectMulti, onSelectLocal } = renderPicker();

    await user.click(screen.getByRole("button", { name: /Jugar online con amigos/ }));
    expect(onSelectMulti).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: /Jugar en persona/ }));
    expect(onSelectLocal).toHaveBeenCalledTimes(1);
  });

  test("Enter and Space select a mode from the keyboard", async () => {
    const user = userEvent.setup();
    const { onSelectMulti, onSelectLocal } = renderPicker();

    screen.getByRole("button", { name: /Jugar online con amigos/ }).focus();
    await user.keyboard("{Enter}");
    expect(onSelectMulti).toHaveBeenCalledTimes(1);

    screen.getByRole("button", { name: /Jugar en persona/ }).focus();
    await user.keyboard(" ");
    expect(onSelectLocal).toHaveBeenCalledTimes(1);
  });

  test("Tab reaches both selectable cards in order", async () => {
    const user = userEvent.setup();
    renderPicker();

    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Jugar online con amigos/ }));
    await user.tab();
    expect(document.activeElement).toBe(screen.getByRole("button", { name: /Jugar en persona/ }));
  });

  test("the in-development card is not a button", () => {
    renderPicker();
    expect(screen.queryByRole("button", { name: /Unirme a una partida online/ })).not.toBeInTheDocument();
    expect(screen.getAllByRole("button")).toHaveLength(2);
  });
});
