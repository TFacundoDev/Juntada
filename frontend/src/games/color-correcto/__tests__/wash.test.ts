import { describe, expect, it } from "vitest";
import { INK_DARK, INK_LIGHT } from "@juntada/color-correcto-scoring";
import { WASH_BASE, washPaint } from "../utils/wash";

describe("washPaint", () => {
  it("falls back to the dark base with light text when there is no color", () => {
    expect(washPaint(null)).toEqual({ background: WASH_BASE, fg: INK_LIGHT, fgSoft: "rgba(255,255,255,.72)" });
  });

  it("paints the color itself with dark ink on light colors", () => {
    expect(washPaint("#ffff00")).toEqual({ background: "#ffff00", fg: INK_DARK, fgSoft: "rgba(21,17,42,.66)" });
  });

  it("paints the color itself with light ink on dark colors", () => {
    expect(washPaint("#1a237e").fg).toBe(INK_LIGHT);
  });

  it("dims the color (55% saturation, 38% lightness) and keeps light text", () => {
    // #ff0000 = hsl(0,100%,50%) → hsl(0,55%,19%)
    expect(washPaint("#ff0000", true)).toEqual({ background: "hsl(0,55%,19%)", fg: INK_LIGHT, fgSoft: "rgba(255,255,255,.72)" });
    expect(washPaint("#ffff00", true).fg).toBe(INK_LIGHT);
  });
});
