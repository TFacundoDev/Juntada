import { useEffect, useRef, useState } from "react";

/**
 * Cuenta tipo odómetro hasta `target` (curva que frena al final, como
 * countUp de la referencia). Cada vez que cambia el objetivo cuenta desde el
 * valor que se ve; con `ms` 0 salta directo. `onStep` se llama cuando cambia
 * el número mostrado (para el sonido de las cuentas).
 */
export function useCountUp(target: number, ms: number, onStep?: () => void): number {
  const [value, setValue] = useState(target);
  const shown = useRef(target);
  const stepRef = useRef(onStep);
  useEffect(() => {
    stepRef.current = onStep;
  });

  useEffect(() => {
    const from = shown.current;
    if (ms <= 0 || from === target || typeof requestAnimationFrame !== "function") {
      shown.current = target;
      setValue(target);
      return;
    }
    // El inicio es el primer cuadro: todo se mide con el reloj de rAF.
    let t0: number | null = null;
    let frame = 0;
    let last = Math.round(from * 100);
    const tick = (now: number) => {
      t0 ??= now;
      const t = Math.min((now - t0) / ms, 1);
      const v = from + (target - from) * (1 - Math.pow(1 - t, 3));
      shown.current = v;
      setValue(v);
      const cents = Math.round(v * 100);
      if (cents !== last) {
        last = cents;
        stepRef.current?.();
      }
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, ms]);

  return value;
}
