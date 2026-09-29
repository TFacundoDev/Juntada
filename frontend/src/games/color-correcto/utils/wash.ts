import { hexToHsl, inkOn, INK_LIGHT } from "@juntada/color-correcto-scoring";

// Fondo cuando no hay color (intro, resultado): el --bg de la referencia.
export const WASH_BASE = "#0f0c1d";

export interface WashPaint {
  background: string;
  fg: string;
  fgSoft: string;
}

const FG_SOFT_LIGHT = "rgba(255,255,255,.72)";
const FG_SOFT_DARK = "rgba(21,17,42,.66)";

/**
 * Qué pinta el fondo del juego y con qué tinta va el texto encima (`paint()`
 * de la referencia). `dim` es la versión oscurecida del color mientras se
 * muestra: el orbe lleva el color real y el fondo solo lo acompaña, así que
 * el texto encima siempre es claro.
 */
export function washPaint(color: string | null, dim = false): WashPaint {
  if (!color) return { background: WASH_BASE, fg: INK_LIGHT, fgSoft: FG_SOFT_LIGHT };
  if (dim) {
    const { h, s, l } = hexToHsl(color);
    return { background: `hsl(${h},${Math.round(s * 0.55)}%,${Math.round(l * 0.38)}%)`, fg: INK_LIGHT, fgSoft: FG_SOFT_LIGHT };
  }
  const fg = inkOn(color);
  return { background: color, fg, fgSoft: fg === INK_LIGHT ? FG_SOFT_LIGHT : FG_SOFT_DARK };
}
