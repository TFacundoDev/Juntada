import { render, screen } from "@testing-library/react";
import { describe, expect, test } from "vitest";
import { PodiumBoard, type ScoreboardEntry } from "../PodiumBoard";

const entries: ScoreboardEntry[] = [
  { id: "a", name: "Ana", score: 30 },
  { id: "b", name: "Beto", score: 50, isMe: true },
  { id: "c", name: "Cami", score: 10 },
  { id: "d", name: "Dani", score: 5 },
];

describe("PodiumBoard", () => {
  test("ordena por puntaje y marca al propio jugador", () => {
    render(<PodiumBoard entries={entries} />);

    expect(screen.getByText("Beto (vos)")).toBeInTheDocument();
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

    expect(screen.getByText("50 pts")).toHaveStyle({ color: "#ff0000" });
    expect(screen.getByText("30 pts")).toHaveStyle({ color: "#00ff00" });
  });
});
