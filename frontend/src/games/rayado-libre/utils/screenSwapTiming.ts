import type { ScreenSwapTiming } from "../../../components/game-kit/ScreenSwap";

/** `show()` de la referencia de Rayado: sale en 200ms subiendo 10px, entra en 300ms desde 14px más abajo. */
export const RAYADO_SCREEN_SWAP: ScreenSwapTiming = {
  outMs: 200,
  outShiftPx: 10,
  inMs: 300,
  inShiftPx: 14,
  inEasing: "cubic-bezier(.2,.8,.3,1)",
};
