import type { ReactNode } from "react";
import clsx from "clsx";
import { LETTERS } from "@juntada/tutifruti-data";
import { useDrawSequence, type DrawSequenceInput } from "../../hooks/useDrawSequence";
import { LetterCylinder } from "./LetterCylinder";
import { LetterBadgeReveal } from "./LetterBadgeReveal";
import { BadgeBox, LetterBadge } from "./LetterBadge";
import { UsedLetters } from "./UsedLetters";

/**
 * Pantalla del sorteo (#sDraw de la referencia): la ruleta gira hasta la
 * letra y se transforma en su insignia. `actions` (confirmar, cambiar o
 * sortear otra) aparece recién cuando la letra ya se ve.
 */
export function LetterDraw({
  idleCaption,
  footer,
  actions,
  usedLetters,
  ...sequence
}: DrawSequenceInput & {
  /** Texto cuando todavía no hay letra (sorteo local antes del primer toque). */
  idleCaption?: string;
  footer?: ReactNode;
  actions?: ReactNode;
  usedLetters: readonly string[];
}) {
  const { spin, rootRef, stageRef, stage, revealAnimated, actionsShown } = useDrawSequence(sequence);
  const { letter, drawId } = sequence;
  const spinning = stage === "spinning";
  const caption = spinning ? "Sorteando letra…" : letter ? "La letra es" : idleCaption;

  return (
    <section ref={rootRef} aria-label="Sorteo de la letra" className="flex w-full flex-col items-center text-center">
      <p className="mb-[18px] min-h-[22px] text-[15px] text-play-muted" aria-live="polite">
        {caption}
      </p>
      <div className={clsx("flex w-full justify-center", !spinning && "hidden")}>
        <LetterCylinder letters={LETTERS} spin={spin} stageRef={stageRef} />
      </div>
      {!spinning &&
        (letter ? (
          <LetterBadgeReveal key={`${drawId}-${letter}`} letter={letter} animate={revealAnimated} />
        ) : (
          <BadgeBox>
            <LetterBadge>?</LetterBadge>
          </BadgeBox>
        ))}
      {footer}
      <div
        className={clsx(
          "mt-[26px] flex w-full max-w-[280px] flex-col items-center gap-3 transition-[opacity,translate] duration-300 motion-reduce:transition-none",
          actionsShown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-2.5 opacity-0",
        )}
      >
        {actions}
      </div>
      <UsedLetters letters={usedLetters} />
    </section>
  );
}
