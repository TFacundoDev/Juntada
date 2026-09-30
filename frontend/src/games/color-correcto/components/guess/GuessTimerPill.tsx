import { useEffect, useRef } from "react";
import clsx from "clsx";
import { useCountdownSeconds } from "../../../../components/game-kit/hooks/useCountdownSeconds";
import { useAnimationGate } from "../../../../components/game-kit/hooks/useAnimationGate";
import { useColorCorrectoSfxContext } from "../../hooks/colorCorrectoSfxContext";

const URGENT_SECONDS = 5;

/** Reloj de la fase de adivinar (solo con tiempo configurado): rojo y con tick en los últimos 5 s. */
export function GuessTimerPill({ endsAt }: { endsAt: number }) {
  const { secs } = useCountdownSeconds(endsAt);
  const sfx = useColorCorrectoSfxContext();
  const canAnimate = useAnimationGate();
  const lastTicked = useRef<number | null>(null);
  const urgent = secs <= URGENT_SECONDS;

  useEffect(() => {
    if (secs <= 0 || !urgent || lastTicked.current === secs || !canAnimate()) return;
    lastTicked.current = secs;
    sfx.play("tick");
  }, [secs, urgent, sfx, canAnimate]);

  return (
    <div
      role="timer"
      aria-label={`Quedan ${secs} segundos`}
      className={clsx(
        "absolute top-1.5 right-0 rounded-full px-2.5 py-1 text-sm font-extrabold tabular-nums",
        urgent ? "bg-cc-urgent text-white" : "bg-cc-chip",
      )}
    >
      {secs}
    </div>
  );
}
