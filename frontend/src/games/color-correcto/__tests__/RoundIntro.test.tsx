import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { RoundIntro } from "../components/intro/RoundIntro";

describe("RoundIntro", () => {
  it("announces the round with the reference's subtitle", () => {
    render(<RoundIntro round={{ number: 3, total: 3 }} />);
    expect(screen.getByRole("heading", { name: "Ronda 3" })).toBeInTheDocument();
    expect(screen.getByText("Última. Todo se define acá.")).toBeInTheDocument();
  });

  it("never says last in endless mode", () => {
    render(<RoundIntro round={{ number: 9, total: null }} />);
    expect(screen.getByText("Otra vez: memorizá y recreá.")).toBeInTheDocument();
  });
});
