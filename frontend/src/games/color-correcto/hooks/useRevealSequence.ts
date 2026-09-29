import { useEffect, useState } from "react";
import { useAnimationGate } from "../../../components/game-kit/hooks/useAnimationGate";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import { revealTimeline, type RevealTimeline } from "../utils/revealTimeline";

// Etapas de la revelación, en orden: costura, barrido de tu color, nota,
// veredicto, rueda, tabla, reordenamiento y fin (visor y botones).
export const STAGE = { seam: 0, sweep: 1, score: 2, verdict: 3, wheel: 4, table: 5, reorder: 6, done: 7 } as const;
export type Stage = (typeof STAGE)[keyof typeof STAGE];

export interface RevealState {
  stage: Stage;
  /** Cuántos puntos ya cayeron en la rueda. */
  dropped: number;
  /** false = se llegó al resultado sin verlo en vivo (reconexión): todo quieto. */
  live: boolean;
  reduced: boolean;
  timeline: RevealTimeline;
}

/**
 * Corre la revelación una vez por resultado. `onStage` recibe cada etapa y
 * cada punto que cae, para los sonidos y la vibración. Al volver de otra
 * pestaña o reconectar ya en el resultado, arranca directo en el final.
 */
export function useRevealSequence(dots: number, onStage: (stage: Stage | "dot" | "target") => void): RevealState {
  const canAnimate = useAnimationGate();
  const reduced = usePrefersReducedMotion();
  const [live] = useState(canAnimate);
  const [timeline] = useState(() => revealTimeline(dots, reduced));
  const [stage, setStage] = useState<Stage>(live ? STAGE.seam : STAGE.done);
  const [dropped, setDropped] = useState(live ? 0 : dots);

  useEffect(() => {
    if (!live) return;
    const at = (ms: number, run: () => void) => setTimeout(run, ms);
    const go = (s: Stage) => () => {
      setStage(s);
      onStage(s);
    };
    onStage(STAGE.seam);
    const ids = [
      at(timeline.sweepAt, go(STAGE.sweep)),
      at(timeline.scoreAt, go(STAGE.score)),
      at(timeline.verdictAt, go(STAGE.verdict)),
      at(timeline.wheelAt, go(STAGE.wheel)),
      at(timeline.targetAt, () => onStage("target")),
      ...timeline.dotsAt.map((ms, i) =>
        at(ms, () => {
          setDropped(i + 1);
          onStage("dot");
        }),
      ),
      at(timeline.tableAt, go(STAGE.table)),
      at(timeline.reorderAt, go(STAGE.reorder)),
      at(timeline.doneAt, go(STAGE.done)),
    ];
    return () => ids.forEach(clearTimeout);
    // Una sola vez por resultado (quien lo monta usa una clave por ronda).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { stage, dropped, live, reduced, timeline };
}
