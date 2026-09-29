import { useMemo, useRef, useState, type ReactNode } from "react";
import clsx from "clsx";
import { usePrefersReducedMotion } from "../../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useColorCorrectoSfxContext } from "../../hooks/colorCorrectoSfxContext";
import { useCountUp } from "../../hooks/useCountUp";
import { STAGE, useRevealSequence, type Stage } from "../../hooks/useRevealSequence";
import type { ResultPlayer } from "../../types/result";
import {
  byScoreDesc,
  CONFETTI_MIN_SCORE,
  cycleFocus,
  dropOrder,
  guessersOf,
  initialFocus,
  verdictLine,
  verdictVibration,
  viewerLabels,
} from "../../utils/result";
import { SCORE_COUNT_MS } from "../../utils/revealTimeline";
import { ColorWheel } from "./ColorWheel";
import { CompareViewer } from "./CompareViewer";
import { Confetti } from "./Confetti";
import { ScoreLine } from "./ScoreLine";
import { ViewerChips } from "./ViewerChips";
import { ResultTable } from "./ResultTable";
import { ACTIONS_CLEARANCE } from "./ResultActions";

// Cuenta de la nota al elegir a otro jugador en el visor.
const SWAP_COUNT_MS = 450;

interface ResultScreenProps {
  target: string;
  players: ResultPlayer[];
  /** null en local (no hay "vos"). */
  meId: string | null;
  /** Botones y avisos de abajo de la tabla. */
  actions: (shown: boolean, animate: boolean) => ReactNode;
}

/**
 * Resultado de la ronda: la costura que se abre con tu color, la nota, la
 * rueda y la tabla, en el orden de la referencia v2; al final, el visor para
 * ver la comparación de cualquier jugador.
 */
export function ResultScreen({ target, players, meId, actions }: ResultScreenProps) {
  const sfx = useColorCorrectoSfxContext();
  const guessers = useMemo(() => guessersOf(players), [players]);
  const ranked = useMemo(() => byScoreDesc(guessers), [guessers]);
  const falling = useMemo(() => dropOrder(guessers), [guessers]);
  const firstFocus = initialFocus(guessers, meId);
  const [focus, setFocus] = useState<string | null>(null);
  const [swaps, setSwaps] = useState(0);
  const [confetti, setConfetti] = useState<string[] | null>(null);
  const [targetShown, setTargetShown] = useState(false);
  const reduced = usePrefersReducedMotion();
  const viewerRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const tableRef = useRef<HTMLDivElement>(null);

  const subject = guessers.find(g => g.id === (focus ?? firstFocus)) ?? null;
  const isMe = subject?.id === meId;
  const first = guessers.find(g => g.id === firstFocus);
  const scroll = (el: HTMLElement | null) => {
    if (!reduced) el?.scrollIntoView?.({ behavior: "smooth", block: "nearest" });
  };

  const reveal = useRevealSequence(guessers.length, (s: Stage | "dot" | "target") => {
    if (s === STAGE.seam) sfx.play("whoosh");
    if (s === STAGE.verdict && first) {
      sfx.play("verdict", first.score);
      sfx.vibrate(verdictVibration(first.score));
      if (first.score >= CONFETTI_MIN_SCORE && !reduced) setConfetti([target, first.guess, "#fff"]);
    }
    if (s === STAGE.wheel) scroll(captionRef.current);
    if (s === STAGE.table) scroll(tableRef.current);
    if (s === "target") setTargetShown(true);
    if (s === "dot") sfx.play("pop");
  });
  const { stage, live } = reveal;
  const done = stage === STAGE.done;

  const countSound = () => {
    if (Math.random() < 0.5) sfx.play("count");
  };
  const score = useCountUp(
    stage >= STAGE.score && subject ? subject.score : 0,
    !live ? 0 : swaps > 0 ? SWAP_COUNT_MS : SCORE_COUNT_MS,
    countSound,
  );

  const pick = (id: string | null) => {
    if (!done || !id || id === (focus ?? firstFocus)) return;
    setFocus(id);
    setSwaps(n => n + 1);
    sfx.play("pop");
    sfx.vibrate(8);
  };
  const ids = ranked.map(g => g.id);
  const cycle = (dir: 1 | -1) => {
    const next = cycleFocus(ids, focus ?? firstFocus, dir);
    pick(next);
    return next;
  };

  const labels = viewerLabels(isMe ? null : (subject?.name ?? null));
  const verdict = stage >= STAGE.verdict && subject ? verdictLine(subject.score, isMe ? null : subject.name) : null;
  const verdictAnimation = !live ? null : swaps > 0 ? "animate-cc-verdict-swap motion-reduce:animate-none" : "animate-cc-verdict";

  return (
    <section
      aria-label="Resultado de la ronda"
      className={clsx(ACTIONS_CLEARANCE, "@min-cc-compu:grid @min-cc-compu:grid-cols-2 @min-cc-compu:items-start @min-cc-compu:gap-x-10")}
    >
      {confetti && <Confetti colors={confetti} />}
      <div ref={viewerRef} className="@min-cc-compu:sticky @min-cc-compu:top-[calc(var(--jt-content-pad-top)+8px)]">
        {subject && (
          <CompareViewer
            target={target}
            guess={subject.guess}
            label={labels.half}
            watching={swaps > 0 ? labels.watching : null}
            seamShown={stage >= STAGE.seam}
            guessShown={stage >= STAGE.sweep}
            animate={live}
            swapKey={`${subject.id}-${swaps}`}
            swapped={swaps > 0}
            onSwipe={done ? cycle : undefined}
          />
        )}
        <ScoreLine
          value={score}
          verdict={verdict}
          bumpKey={live && stage >= STAGE.verdict && swaps === 0 ? 1 : 0}
          verdictKey={`${subject?.id}-${swaps}`}
          verdictAnimation={verdictAnimation}
        />
        <div className={clsx(!done && "invisible")}>
          {done && <ViewerChips players={ranked} meId={meId} focus={focus ?? firstFocus} onFocus={pick} onCycle={cycle} />}
          <p
            className={clsx("mt-0 mb-3.5 text-center text-xs text-cc-muted", done && live && "animate-cc-fade motion-reduce:animate-none")}
          >
            Tocá a otro jugador (o deslizá el color) para ver cómo le fue
          </p>
        </div>
      </div>
      <div>
        <ColorWheel
          target={target}
          players={falling}
          meId={meId}
          showTarget={!live || targetShown}
          dropped={reveal.dropped}
          animate={live}
          reduced={reduced}
          focus={done ? (focus ?? firstFocus) : null}
        />
        <p ref={captionRef} className="mt-0 mb-3.5 text-center text-xs text-cc-muted">
          El de borde blanco es el color real: cuanto más cerca, mejor
        </p>
        <div ref={tableRef}>
          <ResultTable
            players={players}
            target={target}
            meId={meId}
            focus={done ? (focus ?? firstFocus) : null}
            counted={stage >= STAGE.table}
            reordered={stage >= STAGE.reorder}
            animate={live}
            reduced={reduced}
            onCount={countSound}
            onSelect={
              done
                ? id => {
                    pick(id);
                    scroll(viewerRef.current);
                  }
                : undefined
            }
          />
        </div>
      </div>
      {/* Barra fija al pie, del ancho de las dos columnas. */}
      {actions(done, live)}
    </section>
  );
}
