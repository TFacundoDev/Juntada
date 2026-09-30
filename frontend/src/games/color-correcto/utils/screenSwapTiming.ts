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

// Llegada al final: más lenta y con profundidad, para que se lea como el
// cierre de la partida y no como una ronda más. El resultado se aleja y se
// apaga, y el final entra acercándose sin desplazarse.
export const COLOR_CORRECTO_FINAL_SWAP: ScreenSwapTiming = {
  outMs: 360,
  outShiftPx: 0,
  outScale: 0.96,
  outEasing: "cubic-bezier(.4,0,1,1)",
  inMs: 560,
  inShiftPx: 0,
  inScale: 0.96,
  inEasing: "cubic-bezier(.2,.8,.3,1)",
};
