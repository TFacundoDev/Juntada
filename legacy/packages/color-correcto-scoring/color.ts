// Color-space conversions shared by the scoring below, the backend engine
// and both frontend modes. Targets and guesses travel as hex; the picker,
// the color wheel and the color names work in HSL — these keep both sides
// converting through one implementation.

/** h: 0-360, s/l: 0-100 — the ranges the picker sliders use directly. */
export interface Hsl {
  h: number;
  s: number;
  l: number;
}

export const HEX_RE = /^#[0-9a-fA-F]{6}$/;

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - c / 2;
  const [r0, g0, b0] =
    h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
  return [Math.round((r0 + m) * 255), Math.round((g0 + m) * 255), Math.round((b0 + m) * 255)];
}

function toHex(r: number, g: number, b: number): string {
  return `#${[r, g, b].map(v => v.toString(16).padStart(2, "0")).join("")}`;
}

export function hslToHex(h: number, s: number, l: number): string {
  return toHex(...hslToRgb(h, s / 100, l / 100));
}

export function hexToRgb(hex: string): [number, number, number] {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}

/**
 * Inverse of hslToHex, rounded to whole units like the sliders — so a
 * round trip can drift by a unit (hsl) or a few 8-bit steps per channel
 * (hex), never enough to change how the color looks.
 */
export function hexToHsl(hex: string): Hsl {
  const [r, g, b] = hexToRgb(hex).map(v => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  if (d === 0) return { h: 0, s: 0, l: Math.round(l * 100) };
  const s = d / (1 - Math.abs(2 * l - 1));
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { h: Math.round((h * 60 + 360) % 360), s: Math.round(s * 100), l: Math.round(l * 100) };
}

// WCAG relative luminance (sRGB channels linearized first).
function luminance(hex: string): number {
  const [r, g, b] = hexToRgb(hex).map(v => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export const INK_DARK = "#15112a";
export const INK_LIGHT = "#ffffff";

/** Text color that stays readable over `hex`: dark ink on light colors, white on the rest. */
export function inkOn(hex: string): string {
  return luminance(hex) > 0.36 ? INK_DARK : INK_LIGHT;
}
