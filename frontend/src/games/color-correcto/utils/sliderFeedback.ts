import type { Hsl } from "@juntada/color-correcto-scoring";

// Vibración de 4 ms al arrastrar: cada 15° de tono o 5 puntos de saturación
// o brillo desde la última vez que vibró ese deslizador.
const STEP: Record<keyof Hsl, number> = { h: 15, s: 5, l: 5 };
export const SLIDER_TICK_MS = 4;

export function crossedStep(key: keyof Hsl, value: number, lastBuzz: number): boolean {
  return Math.abs(value - lastBuzz) >= STEP[key];
}
