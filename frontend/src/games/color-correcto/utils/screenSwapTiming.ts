import type { ScreenSwapTiming } from "../../../components/game-kit/ScreenSwap";

// show() de la referencia v2: la pantalla que se va se desvanece en 220 ms
// (sin desplazarse) y la nueva entra desde 12 px más abajo en 320 ms.
export const COLOR_CORRECTO_SCREEN_SWAP: ScreenSwapTiming = {
  outMs: 220,
  outShiftPx: 0,
  inMs: 320,
  inShiftPx: 12,
  inEasing: "cubic-bezier(.2,.8,.3,1)",
};
