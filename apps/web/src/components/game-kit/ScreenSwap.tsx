import { createContext, useContext, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { usePrefersReducedMotion } from "./hooks/usePrefersReducedMotion";
import { useAnimationGate } from "./hooks/useAnimationGate";

/**
 * Tiempos del cambio de pantalla (`show()` de cada referencia v2): la que se
 * va sube `outShiftPx` y se desvanece; la que llega entra desde `inShiftPx`
 * más abajo. Las escalas (1 si se omiten) sirven para un cambio más marcado,
 * como la llegada a un final: la que se va se aleja y la nueva se acerca.
 */
export interface ScreenSwapTiming {
  outMs: number;
  outShiftPx: number;
  outScale?: number;
  outEasing?: string;
  inMs: number;
  inShiftPx: number;
  inScale?: number;
  inEasing: string;
}

const LeavingContext = createContext(false);

/**
 * true mientras la pantalla que contiene a quien lo llama se está yendo:
 * sirve a lo que va por portal (una barra fija al pie), que no hereda la
 * opacidad animada y si no quedaría visible hasta el corte.
 */
export function useScreenLeaving(): boolean {
  return useContext(LeavingContext);
}

const scaled = (scale: number | undefined) => (scale == null ? "" : ` scale(${scale})`);

const canUseWaapi = (el: HTMLElement | null): el is HTMLElement => !!el && typeof el.animate === "function";

/**
 * Cambio de pantalla de un juego (ej. Rayado: elegir → dibujar → revelación
 * → podio; Tutifruti: sorteo → escritura → revisión → resultados). A
 * diferencia de `PhaseTransition` (solo la entrada), acá la pantalla
 * anterior se queda montada mientras dura su salida y recién después entra
 * la nueva. Sin Web Animations, con movimiento reducido o al
 * volver de otra pestaña el cambio es inmediato: se muestra el estado
 * actual sin animaciones atrasadas.
 */
export function ScreenSwap({ screenKey, timing, children }: { screenKey: string; timing: ScreenSwapTiming; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const canAnimate = useAnimationGate();
  const [shownKey, setShownKey] = useState(screenKey);
  // Lo último que se dibujó de la pantalla que se está yendo.
  const lastShown = useRef<ReactNode>(children);
  const leaving = shownKey !== screenKey;
  if (!leaving) lastShown.current = children;

  useLayoutEffect(() => {
    if (!leaving) return;
    const el = ref.current;
    if (!canUseWaapi(el) || reduced || !canAnimate()) {
      setShownKey(screenKey);
      return;
    }
    const out = el.animate([{ opacity: 1 }, { opacity: 0, transform: `translateY(-${timing.outShiftPx}px)${scaled(timing.outScale)}` }], {
      duration: timing.outMs,
      easing: timing.outEasing,
      fill: "forwards",
    });
    out.onfinish = () => setShownKey(screenKey);
    return () => {
      out.onfinish = null;
      out.cancel();
    };
  }, [leaving, screenKey, reduced, canAnimate, timing]);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!canUseWaapi(el) || !canAnimate()) return;
    el.animate(
      [
        { opacity: 0, transform: `translateY(${timing.inShiftPx}px)${scaled(timing.inScale)}` },
        { opacity: 1, transform: "none" },
      ],
      { duration: reduced ? 1 : timing.inMs, easing: timing.inEasing },
    );
    // Solo cuando entra una pantalla nueva.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownKey]);

  return (
    <div key={shownKey} ref={ref}>
      <LeavingContext.Provider value={leaving}>{leaving ? lastShown.current : children}</LeavingContext.Provider>
    </div>
  );
}
