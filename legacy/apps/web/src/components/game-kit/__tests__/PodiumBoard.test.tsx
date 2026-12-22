import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { PodiumBoard, rankEntries, type ScoreboardEntry } from "../PodiumBoard";

const entries: ScoreboardEntry[] = [
  { id: "a", name: "Ana", score: 30 },
  { id: "b", name: "Beto", score: 50, isMe: true },
  { id: "c", name: "Cami", score: 10 },
  { id: "d", name: "Dani", score: 5 },
];

describe("PodiumBoard", () => {
  test("ordena por puntaje y marca al propio jugador", () => {
    render(<PodiumBoard entries={entries} />);

    // El "(vos)" va aparte del nombre: así se corta el nombre largo y no la marca.
    expect(screen.getByText("Beto").parentElement).toHaveTextContent(/^Beto\s*\(vos\)$/);
    expect(screen.getByText(/\(vos\)/)).toBeInTheDocument();
    expect(screen.getByText("50 pts")).toBeInTheDocument();
    expect(screen.getByText("30 pts")).toBeInTheDocument();
    expect(screen.getByText("10 pts")).toBeInTheDocument();
  });

  test("muestra el resto de la tabla desde el 4° puesto", () => {
    render(<PodiumBoard entries={entries} />);

    expect(screen.getByText("Resto de la tabla")).toBeInTheDocument();
    expect(screen.getByText("Dani")).toBeInTheDocument();
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  test("con 3 jugadores o menos no muestra el resto", () => {
    render(<PodiumBoard entries={entries.slice(0, 3)} />);

    expect(screen.queryByText("Resto de la tabla")).not.toBeInTheDocument();
  });

  test("aplica la terna de colores recibida al puntaje de cada puesto", () => {
    render(<PodiumBoard entries={entries.slice(0, 3)} colors={["#ff0000", "#00ff00", "#0000ff"]} />);

    // La terna se publica como variables CSS; cada puesto la lee con su clase.
    const podium = screen.getByTestId("podium");
    expect(podium.style.getPropertyValue("--podium-1")).toBe("#ff0000");
    expect(podium.style.getPropertyValue("--podium-2")).toBe("#00ff00");
    expect(podium.style.getPropertyValue("--podium-3")).toBe("#0000ff");
    expect(screen.getByText("50 pts")).toHaveClass("text-[var(--podium-1)]");
    expect(screen.getByText("30 pts")).toHaveClass("text-[var(--podium-2)]");
  });

  test("entre empatados en puntaje, primero quien ganó el desempate, con su leyenda", () => {
    const tied: ScoreboardEntry[] = [
      { id: "a", name: "Ana", score: 40 },
      { id: "b", name: "Beto", score: 40, tiebreakWin: true },
      { id: "c", name: "Cami", score: 10 },
    ];
    render(<PodiumBoard entries={tied} />);

    expect(screen.getByText("Ganó el desempate")).toBeInTheDocument();
    expect(rankEntries(tied).map(e => e.id)).toEqual(["b", "a", "c"]);
  });

  test("el desempate nunca pasa por encima de un puntaje mayor", () => {
    const ranked = rankEntries([
      { id: "a", name: "Ana", score: 50 },
      { id: "b", name: "Beto", score: 40, tiebreakWin: true },
    ]);
    expect(ranked.map(e => e.id)).toEqual(["a", "b"]);
  });

  test("sin desempate no aparece ninguna leyenda", () => {
    render(<PodiumBoard entries={entries} />);

    expect(screen.queryByText("Ganó el desempate")).not.toBeInTheDocument();
  });
});
