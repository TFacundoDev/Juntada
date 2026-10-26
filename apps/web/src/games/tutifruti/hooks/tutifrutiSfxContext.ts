import { createContext, useContext } from "react";
import type { TutifrutiSfx } from "./useTutifrutiSfx";

/**
 * El sonido del juego, montado una sola vez en RoundView (online) o LocalGame
 * (local) y leído por cada pieza que suena (ruleta, reloj, categorías,
 * revisión, tabla) en vez de pasarlo prop por prop por todas las fases.
 */
export const TutifrutiSfxContext = createContext<TutifrutiSfx | undefined>(undefined);

export function useTutifrutiSfxContext(): TutifrutiSfx {
  const sfx = useContext(TutifrutiSfxContext);
  if (sfx === undefined) throw new Error("useTutifrutiSfxContext must be used within TutifrutiSfxContext.Provider");
  return sfx;
}
