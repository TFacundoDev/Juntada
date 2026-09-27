import { useEffect, useRef, type CSSProperties } from "react";
import clsx from "clsx";
import { timerUrgencyColor, useCountdownSeconds } from "../../../../components/game-kit/hooks/useCountdownSeconds";
import { useAnimationGate } from "../../../../components/game-kit/hooks/useAnimationGate";
import { useTutifrutiSfxContext } from "../../hooks/tutifrutiSfxContext";

// Circunferencia del anillo (r=28 en un viewBox de 64), como la referencia.
const CIRCUMFERENCE = 175.9;
const URGENT_SECONDS = 10;

/**
 * Reloj circular de la escritura con el `timerEnd` del servidor: verde, naranja
 * con menos de 30 s y rojo con menos de 15. En los últimos 10 s late, suena
 * `beat` y vibra una vez por segundo.
 */
export function CountdownClock({ timerEnd, totalSeconds }: { timerEnd: number; totalSeconds: number }) {
  const { secs } = useCountdownSeconds(timerEnd, totalSeconds);
  const sfx = useTutifrutiSfxContext();
  const canAnimate = useAnimationGate();
  const lastSec = useRef(secs);
  const urgent = secs > 0 && secs <= URGENT_SECONDS;

  useEffect(() => {
    if (secs === lastSec.current) return;
    lastSec.current = secs;
    if (urgent && canAnimate()) {
      sfx.play("beat");
      sfx.vibrate(8);
    }
  }, [secs, urgent, sfx, canAnimate]);

  const left = Math.min(1, Math.max(0, secs / Math.max(1, totalSeconds)));
  return (
    <div
      role="timer"
      aria-label={`Quedan ${secs} segundos`}
      className={clsx(
        "relative size-[62px] flex-none @min-tf-compu:order-3 @min-tf-compu:size-[84px] landscape-short:size-12",
        urgent && "animate-play-beat motion-reduce:animate-none",
      )}
      // El color de urgencia cambia con el tiempo: no puede ser una clase estática.
      style={{ "--tcol": timerUrgencyColor(secs) } as CSSProperties}
    >
      <svg viewBox="0 0 64 64" aria-hidden="true" className="size-full -rotate-90">
        <circle cx="32" cy="32" r="28" fill="none" strokeWidth="5" className="stroke-[rgba(127,119,221,0.15)]" />
        <circle
          cx="32"
          cy="32"
          r="28"
          fill="none"
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={(CIRCUMFERENCE * (1 - left)).toFixed(1)}
          className="stroke-(--tcol) [transition:stroke_0.4s,stroke-dashoffset_0.5s_linear] motion-reduce:transition-none"
        />
      </svg>
      <b className="absolute inset-0 grid place-items-center font-unbounded text-base text-(--tcol) @min-tf-compu:text-[22px] landscape-short:text-sm">
        {secs}
      </b>
    </div>
  );
}
