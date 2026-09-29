import { useEffect, useState } from "react";
import { useAnimationGate } from "../../../components/game-kit/hooks/useAnimationGate";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useColorCorrectoSfxContext } from "./colorCorrectoSfxContext";

// Lo que dura la disolución del orbe (cc-orb-out).
export const HIDE_MS = 900;

/**
 * Cuando termina de mostrarse el color (`showing` pasa a false en vivo), el
 * orbe se disuelve antes de pasar a adivinar: devuelve true mientras dura
 * esa disolución, para que la pantalla de mostrar se quede montada. Suena
 * `hide` y vibra. Al volver de otra pestaña o reconectar ya en adivinar no
 * se repite nada; con movimiento reducido no hay disolución.
 */
export function useHideBeat(showing: boolean): boolean {
  const sfx = useColorCorrectoSfxContext();
  const canAnimate = useAnimationGate();
  const reduced = usePrefersReducedMotion();
  const [prevShowing, setPrevShowing] = useState(showing);
  const [hiding, setHiding] = useState(false);
  // Cuántas veces se escondió el color en vivo: cada una suena una vez.
  const [hides, setHides] = useState(0);

  // Se decide en el render (no en un efecto) para que la pantalla de
  // adivinar no llegue a pintarse un cuadro antes de la disolución.
  if (prevShowing !== showing) {
    setPrevShowing(showing);
    if (prevShowing && !showing && canAnimate()) {
      setHides(n => n + 1);
      setHiding(!reduced);
    }
  }

  useEffect(() => {
    if (hides === 0) return;
    sfx.play("hide");
    sfx.vibrate(25);
    // Solo por cada escondida nueva, no cuando cambia el silencio.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hides]);

  useEffect(() => {
    if (!hiding) return;
    const id = setTimeout(() => setHiding(false), HIDE_MS);
    return () => clearTimeout(id);
  }, [hiding]);

  return hiding;
}
