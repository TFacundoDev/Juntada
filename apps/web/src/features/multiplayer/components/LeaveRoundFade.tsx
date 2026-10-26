import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { useAnimationGate } from "../../../components/game-kit/hooks/useAnimationGate";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";

export const LEAVE_ROUND_MS = 320;

/**
 * Salida de la partida al lobby (o al grupo) para cualquier juego: el
 * `ScreenFade` de cada pantalla solo anima la *entrada*, así que al terminar
 * una partida la pantalla del juego desaparecía de golpe. Acá la última
 * pantalla dibujada de la partida se queda montada mientras se desvanece y
 * se aleja, y recién después entra la siguiente con su propio fade. Sin Web
 * Animations, con movimiento reducido o al volver de otra pestaña el cambio
 * es inmediato.
 */
export function LeaveRoundFade({ screenKey, children }: { screenKey: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();
  const canAnimate = useAnimationGate();
  const [shownKey, setShownKey] = useState(screenKey);
  // Lo último que se dibujó de la partida: el elemento guarda las props de
  // ese momento, así la pantalla que se va no se redibuja con la sala nueva.
  const lastShown = useRef<ReactNode>(children);
  const leaving = shownKey === "round" && screenKey !== "round";
  if (!leaving) {
    lastShown.current = children;
    if (shownKey !== screenKey) setShownKey(screenKey);
  }

  useLayoutEffect(() => {
    if (!leaving) return;
    const el = ref.current;
    if (!el || typeof el.animate !== "function" || reduced || !canAnimate()) {
      setShownKey(screenKey);
      return;
    }
    const out = el.animate(
      [
        { opacity: 1, transform: "none", filter: "blur(0)" },
        { opacity: 0, transform: "scale(.97)", filter: "blur(4px)" },
      ],
      { duration: LEAVE_ROUND_MS, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" },
    );
    out.onfinish = () => setShownKey(screenKey);
    return () => {
      out.onfinish = null;
      out.cancel();
    };
  }, [leaving, screenKey, reduced, canAnimate]);

  // Cambiar de clave al salir descarta el `fill: forwards` (un transform
  // pegado atraparía los `position: fixed` de la pantalla siguiente); entre
  // pantallas que no son la partida se mantiene, para no remontar su estado.
  return (
    <div key={shownKey === "round" ? "round" : "rest"} ref={ref}>
      {leaving ? lastShown.current : children}
    </div>
  );
}
