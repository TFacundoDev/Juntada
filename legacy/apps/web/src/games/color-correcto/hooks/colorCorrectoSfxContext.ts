import { createContext, useContext } from "react";
import type { ColorCorrectoSfx } from "./useColorCorrectoSfx";

/**
 * El sonido del juego, montado una sola vez en RoundView (online) o LocalGame
 * (local) y leído por cada pantalla que suena (mostrar, adivinar, rivales,
 * relojes) en vez de pasarlo prop por prop.
 */
export const ColorCorrectoSfxContext = createContext<ColorCorrectoSfx | undefined>(undefined);

export function useColorCorrectoSfxContext(): ColorCorrectoSfx {
  const sfx = useContext(ColorCorrectoSfxContext);
  if (sfx === undefined) throw new Error("useColorCorrectoSfxContext must be used within ColorCorrectoSfxContext.Provider");
  return sfx;
}
