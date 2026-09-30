import { useState } from "react";
import clsx from "clsx";
import { useAnimationGate } from "../../../../components/game-kit/hooks/useAnimationGate";
import { introSubtitle, type RoundInfo } from "../../utils/roundText";
import { SCREEN_HEIGHT } from "../../utils/layout";

/** "Ronda N" grande entre rondas (dura INTRO_MS; quien la monta decide cuándo sale). */
export function RoundIntro({ round }: { round: RoundInfo }) {
  const canAnimate = useAnimationGate();
  // Al volver de otra pestaña en plena intro se muestra quieta.
  const [animate] = useState(canAnimate);
  return (
    <section className={clsx(SCREEN_HEIGHT, "flex flex-col items-center justify-center px-4 text-center")}>
      <h2
        className={clsx(
          "m-0 font-instrument text-[88px] font-normal leading-none",
          animate && "animate-cc-intro motion-reduce:animate-none",
        )}
      >
        Ronda {round.number}
      </h2>
      <p className="mt-2 mb-0 text-base text-cc-muted">{introSubtitle(round)}</p>
    </section>
  );
}
