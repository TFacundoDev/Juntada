import { describe, test, expect, vi, afterEach } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LocalGame } from "../LocalGame";

// Reduced motion: the wheel spins for 600ms (like the reference) instead of
// 3.8s, so tests can wait for the real draw → reveal sequence.
vi.mock("../../../components/game-kit/hooks/usePrefersReducedMotion", () => ({ usePrefersReducedMotion: () => true }));
const REVEAL = { timeout: 3000 };

afterEach(() => vi.restoreAllMocks());

// The draw keeps the (hidden, aria-hidden) wheel with every letter in the DOM:
// look only at what a screen reader would read.
const VISIBLE = { ignore: "script, style, [aria-hidden='true'], [aria-hidden='true'] *" };

describe("Tutifrutti LocalGame", () => {
  test("renders the initial 'draw a letter' prompt with categories listed", () => {
    render(<LocalGame />);
    expect(screen.getByText("Tocá para sortear una letra")).toBeInTheDocument();
    expect(screen.getByText("?")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "🎲 Sortear letra" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Nombre/ })).toBeInTheDocument();
  });

  test("the active categories show right under the letter, even before drawing", () => {
    render(<LocalGame />);
    const draw = screen.getByRole("region", { name: "Sorteo de la letra" });
    expect(within(draw).getByText("?", VISIBLE)).toBeInTheDocument();
    expect(draw).toHaveTextContent("Nombre");
  });

  test("drawing a letter shows it alongside the active categories", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = userEvent.setup();
    render(<LocalGame />);

    await user.click(screen.getByRole("button", { name: "🎲 Sortear letra" }));

    const draw = screen.getByRole("region", { name: "Sorteo de la letra" });
    expect(await within(draw).findByText("La letra es", {}, REVEAL)).toBeInTheDocument();
    expect(within(draw).getByText("A", VISIBLE)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "🔀 Nueva letra" })).toBeInTheDocument();
    expect(draw).toHaveTextContent("Nombre");
  });

  test("disabling a category removes it from the letter card", async () => {
    const user = userEvent.setup();
    render(<LocalGame />);

    await user.click(screen.getByRole("button", { name: /Nombre/ }));
    await user.click(screen.getByRole("button", { name: "🎲 Sortear letra" }));

    const draw = screen.getByRole("region", { name: "Sorteo de la letra" });
    expect(draw).not.toHaveTextContent("Nombre");
  });

  test("the letters already drawn show under the current one", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0);
    const user = userEvent.setup();
    render(<LocalGame />);

    await user.click(screen.getByRole("button", { name: "🎲 Sortear letra" }));
    expect(screen.queryByText("Ya salieron:")).not.toBeInTheDocument();

    await user.click(await screen.findByRole("button", { name: "🔀 Nueva letra" }, REVEAL));
    const draw = screen.getByRole("region", { name: "Sorteo de la letra" });
    expect(await within(draw).findByText("B", VISIBLE, REVEAL)).toBeInTheDocument();
    expect(within(draw).getByText("Ya salieron:")).toBeInTheDocument();
    const used = within(draw).getByText("Ya salieron:").parentElement!;
    expect(within(used).getByText("A")).toBeInTheDocument();
  });

  test("focus mode hides the letter/category pickers and 'Editar configuración' brings them back", async () => {
    const user = userEvent.setup();
    render(<LocalGame />);

    await user.click(screen.getByRole("button", { name: "👁️ Solo letra y categorías" }));

    expect(screen.getByText("Tocá para sortear una letra")).toBeInTheDocument();
    expect(screen.queryByText("Letras")).not.toBeInTheDocument();
    expect(screen.queryByText("Categorías sugeridas")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "⚙️ Editar configuración" }));
    expect(screen.getByText("Letras")).toBeInTheDocument();
  });
});
