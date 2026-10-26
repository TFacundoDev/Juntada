import { afterEach, describe, test, expect, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalGame } from "../LocalGame";

async function addEntry(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.type(screen.getByPlaceholderText("Nombre (ej: Juan, o 'Prenda 1')"), name);
  await user.click(screen.getByRole("button", { name: "Agregar a la ruleta" }));
}

// The spin result lands on a SPIN_MS (4200ms, see LocalGame.tsx) timer: fake
// timers skip it instead of waiting it out in real time.
const SPIN_MS = 4200;

describe("Ruleta LocalGame", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  test("disables starting the wheel below the 2-entry minimum", async () => {
    const user = userEvent.setup();
    render(<LocalGame />);
    expect(screen.getByRole("button", { name: "Empezar a girar" })).toBeDisabled();

    await addEntry(user, "Juan");
    expect(screen.getByRole("button", { name: "Empezar a girar" })).toBeDisabled();

    await addEntry(user, "Ana");
    expect(screen.getByRole("button", { name: "Empezar a girar" })).toBeEnabled();
  });

  test("spinning reveals a result after the animation and lets you spin again in 'keep' mode", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<LocalGame />);

    await user.type(screen.getByPlaceholderText("Nombre (ej: Juan, o 'Prenda 1')"), "Juan");
    await user.click(screen.getByRole("button", { name: "Agregar a la ruleta" }));
    await user.type(screen.getByPlaceholderText("Nombre (ej: Juan, o 'Prenda 1')"), "Ana");
    await user.click(screen.getByRole("button", { name: "Agregar a la ruleta" }));
    await user.click(screen.getByRole("button", { name: "Empezar a girar" }));

    await user.click(screen.getByRole("button", { name: "🎡 Girar la ruleta" }));
    expect(screen.getByRole("button", { name: "Girando..." })).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(SPIN_MS));
    expect(screen.getByText("Salió")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Girar de nuevo" })).toBeInTheDocument();
  });

  test("eliminate mode removes the winner from the wheel and tracks elimination order", async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
    render(<LocalGame />);

    await user.type(screen.getByPlaceholderText("Nombre (ej: Juan, o 'Prenda 1')"), "Juan");
    await user.click(screen.getByRole("button", { name: "Agregar a la ruleta" }));
    await user.type(screen.getByPlaceholderText("Nombre (ej: Juan, o 'Prenda 1')"), "Ana");
    await user.click(screen.getByRole("button", { name: "Agregar a la ruleta" }));

    await user.click(screen.getByRole("button", { name: "Modo" }));
    await user.click(screen.getByText(/Eliminación/));
    await user.click(screen.getByRole("button", { name: "Empezar a girar" }));

    await user.click(screen.getByRole("button", { name: "🎡 Girar la ruleta" }));
    act(() => vi.advanceTimersByTime(SPIN_MS));
    expect(screen.getByText("Salió")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Continuar" }));

    expect(screen.getByText("Orden de eliminación")).toBeInTheDocument();
    expect(screen.getByText("Ganador")).toBeInTheDocument();
  });
});
