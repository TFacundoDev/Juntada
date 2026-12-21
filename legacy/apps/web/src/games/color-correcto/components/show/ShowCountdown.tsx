import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useCountdownSeconds } from "../../../../components/game-kit/hooks/useCountdownSeconds";
import { useAnimationGate } from "../../../../components/game-kit/hooks/useAnimationGate";
import { useColorCorrectoSfxContext } from "../../hooks/colorCorrectoSfxContext";

/**
 * Cuenta regresiva grande sincronizada con el fin de "mostrar" (del servidor
 * online, local en el modo pasándose el celular): pulso en cada número, tick
 * en los últimos 2 y la barra que se vacía en el tiempo que queda.
 */
export function ShowCountdown({ endsAt }: { endsAt: number }) {
  const { secs } = useCountdownSeconds(endsAt);
  const sfx = useColorCorrectoSfxContext();
  const canAnimate = useAnimationGate();
  // La barra arranca desde lo que queda al montar (al reconectar, a mitad).
  const [drainMs] = useState(() => Math.max(0, endsAt - Date.now()));
  const lastTicked = useRef<number | null>(null);

  useEffect(() => {
    if (secs <= 0 || secs > 2 || lastTicked.current === secs || !canAnimate()) return;
    lastTicked.current = secs;
    sfx.play("tick");
  }, [secs, sfx, canAnimate]);

  const shown = Math.max(1, secs);
  return (
    <div>
      <div key={shown} className="animate-cc-count font-instrument text-[64px] leading-none motion-reduce:animate-none" aria-live="off">
        {shown}
      </div>
      <div className="mt-3 h-1.5 overflow-hidden rounded-[3px] bg-black/18" aria-hidden="true">
        <i
          style={{ "--cc-drain-ms": `${drainMs}ms` } as CSSProperties}
          className="block h-full origin-left animate-cc-drain bg-current motion-reduce:animate-none"
        />
      </div>
    </div>
  );
}
