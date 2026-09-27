import { useEffect, useRef } from "react";
import clsx from "clsx";
import { useTutifrutiSfxContext } from "../../hooks/tutifrutiSfxContext";

/**
 * Sello VALE / NO VALE de una palabra. Su tamaño final lo define la clase,
 * no la animación: uno que se pinta sin animar (tarjeta fuera de vista,
 * movimiento reducido) queda a escala 1. Cuando cambia el veredicto con la
 * tarjeta a la vista, cae de golpe (escala 1,45 → 0,94 → 1) y suena.
 */
export function VerdictStamp({
  valid,
  visible,
  onScreen,
  reduced,
}: {
  valid: boolean;
  visible: boolean;
  onScreen: boolean;
  reduced: boolean;
}) {
  const sfx = useTutifrutiSfxContext();
  const ref = useRef<HTMLSpanElement>(null);
  const shown = useRef<boolean | null>(visible ? valid : null);

  useEffect(() => {
    const verdict = visible ? valid : null;
    if (verdict === shown.current) return;
    shown.current = verdict;
    if (verdict === null || !onScreen) return;
    sfx.play(verdict ? "stampOk" : "stampNo");
    if (reduced) return;
    // Anima `scale` (no transform) para sumarse al giro y al centrado de las clases.
    ref.current?.getAnimations?.().forEach(a => a.cancel());
    ref.current?.animate?.(
      [
        { scale: "1.45", opacity: 0 },
        { scale: "0.94", opacity: 1, offset: 0.7 },
        { scale: "1", opacity: 1 },
      ],
      { duration: 260, easing: "ease-out" },
    );
  }, [valid, visible, onScreen, reduced, sfx]);

  return (
    <span
      ref={ref}
      aria-hidden={!visible}
      className={clsx(
        "pointer-events-none absolute top-1/2 right-[94px] -translate-y-1/2 -rotate-10 rounded-md border-2 px-[7px] py-[3px] font-unbounded text-[11px] font-extrabold tracking-[0.04em] whitespace-nowrap @max-tf-chico:right-[82px] @max-tf-chico:px-[5px] @max-tf-chico:py-0.5 @max-tf-chico:text-[10px]",
        visible ? "opacity-100" : "opacity-0",
        valid ? "border-play-mint text-play-mint" : "border-play-danger text-play-danger",
      )}
    >
      {valid ? "VALE" : "NO VALE"}
    </span>
  );
}
