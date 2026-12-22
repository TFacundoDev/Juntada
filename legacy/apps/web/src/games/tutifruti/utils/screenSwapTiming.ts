import type { ScreenSwapTiming } from "../../../components/game-kit/ScreenSwap";

/** `show()` de la referencia de Tutifruti: sale en 220ms (ease-in) subiendo 12px, entra en 320ms desde 16px más abajo. */
export const TUTIFRUTI_SCREEN_SWAP: ScreenSwapTiming = {
  outMs: 220,
  outShiftPx: 12,
  outEasing: "ease-in",
  inMs: 320,
  inShiftPx: 16,
  inEasing: "cubic-bezier(.2,.8,.3,1)",
};
