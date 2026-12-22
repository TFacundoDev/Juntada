import { useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { createPortal } from "react-dom";
import { usePrefersReducedMotion } from "../../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useTutifrutiSfxContext } from "../../hooks/tutifrutiSfxContext";
import type { SlamText } from "../../utils/writing";

// Tiempos de slam() en la referencia.
const HOLD_MS = 1700;
const FADE_MS = 250;
const SHAKE: Keyframe[] = [
  { transform: "none" },
  { transform: "translate(-9px,5px)" },
  { transform: "translate(8px,-6px)" },
  { transform: "translate(-5px,3px)" },
  { transform: "translate(3px,-2px)" },
  { transform: "none" },
];

/**
 * El golpe de fin de escritura: capa oscura con "¡BASTA!" / "¡TIEMPO!" /
 * "¡LISTOS!" enorme, dorado e inclinado, que entra desde escala 3 con rebote
 * mientras la pantalla del juego tiembla. Va por portal (fixed de verdad,
 * aunque el juego esté dentro de una transición con transform).
 */
export function SlamOverlay({ text, shakeRef, onDone }: { text: SlamText; shakeRef: RefObject<HTMLElement>; onDone: () => void }) {
  const sfx = useTutifrutiSfxContext();
  const reduced = usePrefersReducedMotion();
  const layerRef = useRef<HTMLDivElement>(null);
  const bigRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    sfx.play("slam");
    sfx.vibrate([60, 30, 120]);
    layerRef.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: "forwards" });
    bigRef.current?.animate?.(
      [
        { transform: "rotate(-6deg) scale(3)", opacity: 0 },
        { transform: "rotate(-6deg) scale(.92)", opacity: 1, offset: 0.55 },
        { transform: "rotate(-6deg) scale(1)" },
      ],
      { duration: reduced ? 1 : 380, easing: "cubic-bezier(.2,.9,.3,1)" },
    );
    if (!reduced) shakeRef.current?.animate?.(SHAKE, { duration: 420, delay: 180 });
    // Una sola vez: el golpe se monta una vez por ronda.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const id = setTimeout(() => {
      const fade = layerRef.current?.animate?.([{ opacity: 1 }, { opacity: 0 }], { duration: FADE_MS, fill: "forwards" });
      if (fade) fade.onfinish = onDone;
      else onDone();
    }, HOLD_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return createPortal(
    <div
      ref={layerRef}
      role="alert"
      aria-live="assertive"
      className="pointer-events-none fixed inset-0 z-30 flex flex-col items-center justify-center bg-[rgba(10,7,22,0.72)] font-figtree"
    >
      <div
        ref={bigRef}
        className="-rotate-6 font-unbounded text-[clamp(56px,17vw,120px)] font-extrabold text-play-warn [-webkit-text-stroke:2px_var(--color-tf-slam-stroke)] [paint-order:stroke_fill] [text-shadow:0_5px_0_var(--color-tf-slam-shadow),0_0_40px_rgba(226,196,74,0.6)]"
      >
        {text.big}
      </div>
      <div className="mt-3.5 text-[17px] font-semibold text-play-ink">{text.sub}</div>
    </div>,
    document.body,
  );
}
