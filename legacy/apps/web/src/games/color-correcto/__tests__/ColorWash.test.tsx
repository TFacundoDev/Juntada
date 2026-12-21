import { describe, expect, it } from "vitest";
import { render, screen } from "@testing-library/react";
import { ColorWash } from "../components/ColorWash";
import { WASH_BASE } from "../utils/wash";

const wash = () => screen.getByTestId("color-wash");

describe("ColorWash", () => {
  it("renders its content over the dark base when there is no color", () => {
    render(
      <ColorWash color={null}>
        <p>Ronda 1</p>
      </ColorWash>,
    );
    expect(screen.getByText("Ronda 1")).toBeInTheDocument();
    expect(wash().style.getPropertyValue("--cc-wash")).toBe(WASH_BASE);
    expect(wash().style.getPropertyValue("--cc-fg")).toBe("#ffffff");
  });

  it("tints with the color and switches to dark ink on light colors", () => {
    render(<ColorWash color="#ffff00">x</ColorWash>);
    expect(wash().style.getPropertyValue("--cc-wash")).toBe("#ffff00");
    expect(wash().style.getPropertyValue("--cc-fg")).toBe("#15112a");
  });

  it("uses the dimmed color with light ink while showing the target", () => {
    render(
      <ColorWash color="#ffff00" dim>
        x
      </ColorWash>,
    );
    expect(wash().style.getPropertyValue("--cc-wash")).toBe("hsl(60,55%,19%)");
    expect(wash().style.getPropertyValue("--cc-fg")).toBe("#ffffff");
  });

  it("keeps the background and grain layers hidden from assistive tech and pointer events", () => {
    render(<ColorWash color="#336699">x</ColorWash>);
    const layers = wash().querySelectorAll('[aria-hidden="true"]');
    expect(layers).toHaveLength(2);
    layers.forEach(layer => expect(layer.className).toContain("pointer-events-none"));
  });
});
