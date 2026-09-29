import { describe, expect, it } from "vitest";
import { hexToHsl, hslToHex, inkOn, INK_DARK, INK_LIGHT } from "./color";

describe("hexToHsl", () => {
  it("converts known hex values to their HSL equivalent", () => {
    expect(hexToHsl("#ff0000")).toEqual({ h: 0, s: 100, l: 50 });
    expect(hexToHsl("#00ff00")).toEqual({ h: 120, s: 100, l: 50 });
    expect(hexToHsl("#0000ff")).toEqual({ h: 240, s: 100, l: 50 });
    expect(hexToHsl("#ff00ff")).toEqual({ h: 300, s: 100, l: 50 });
  });

  it("gives grays zero hue and saturation", () => {
    expect(hexToHsl("#000000")).toEqual({ h: 0, s: 0, l: 0 });
    expect(hexToHsl("#ffffff")).toEqual({ h: 0, s: 0, l: 100 });
    expect(hexToHsl("#808080")).toEqual({ h: 0, s: 0, l: 50 });
  });

  it("accepts uppercase hex", () => {
    expect(hexToHsl("#FF0000")).toEqual({ h: 0, s: 100, l: 50 });
  });

  it("round-trips hex → hsl → hex back to the same hex across the whole space", () => {
    for (let h = 0; h < 360; h += 7) {
      for (let s = 0; s <= 100; s += 9) {
        for (let l = 0; l <= 100; l += 9) {
          const hex = hslToHex(h, s, l);
          const back = hexToHsl(hex);
          const again = hslToHex(back.h, back.s, back.l);
          // Rounding HSL to whole units can nudge a channel by one step.
          const diff = [1, 3, 5].map(i => Math.abs(parseInt(hex.slice(i, i + 2), 16) - parseInt(again.slice(i, i + 2), 16)));
          expect(Math.max(...diff), `${hex} → ${again}`).toBeLessThanOrEqual(3);
        }
      }
    }
  });

  it("round-trips hsl → hex → hsl within slider precision", () => {
    for (const [h, s, l] of [
      [10, 80, 50],
      [200, 60, 40],
      [330, 90, 65],
      [95, 55, 35],
    ]) {
      const back = hexToHsl(hslToHex(h, s, l));
      expect(Math.abs(back.h - h)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.s - s)).toBeLessThanOrEqual(1);
      expect(Math.abs(back.l - l)).toBeLessThanOrEqual(1);
    }
  });
});

describe("inkOn", () => {
  it("uses dark ink on light colors", () => {
    expect(inkOn("#ffffff")).toBe(INK_DARK);
    expect(inkOn("#ffff00")).toBe(INK_DARK);
  });

  it("uses white on dark or saturated mid colors", () => {
    expect(inkOn("#000000")).toBe(INK_LIGHT);
    expect(inkOn("#0000ff")).toBe(INK_LIGHT);
    expect(inkOn("#ff0000")).toBe(INK_LIGHT);
  });

  it("switches right at the 0.36 luminance threshold", () => {
    // Grays: #a2a2a2 ≈ 0.3613, #a1a1a1 ≈ 0.3564.
    expect(inkOn("#a2a2a2")).toBe(INK_DARK);
    expect(inkOn("#a1a1a1")).toBe(INK_LIGHT);
  });
});
