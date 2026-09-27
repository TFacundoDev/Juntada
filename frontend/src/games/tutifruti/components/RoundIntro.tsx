import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import type { TutifrutiRoundState } from "../types/roundView";
import { BadgeBox, LetterBadge } from "./draw/LetterBadge";

const COUNT_STEPS = [3, 2, 1] as const;
const STEP_MS = 650;

/**
 * Cuenta regresiva 3-2-1 entre confirmar la letra (Setup) y arrancar a
 * escribir — parte del flujo real, con el estilo de la referencia: los
 * números en Unbounded dentro de la insignia violeta. Puramente visual (el
 * servidor ya pasó a "writing"; RoundView retiene WritingPhase hasta que
 * esto llama a `onDone`).
 */
export function RoundIntro({ round, onDone }: { round: TutifrutiRoundState; onDone: () => void }) {
  const [step, setStep] = useState(0);
  const finished = step >= COUNT_STEPS.length;
  const badgeRef = useRef<HTMLDivElement>(null);
  const reduced = usePrefersReducedMotion();

  useEffect(() => {
    const id = setTimeout(() => (finished ? onDone() : setStep(s => s + 1)), STEP_MS);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Cada número entra con el mismo rebote que la insignia de la letra.
  useLayoutEffect(() => {
    if (reduced) return;
    badgeRef.current?.animate?.(
      [
        { transform: "scale(.5)", opacity: 0 },
        { transform: "scale(1)", opacity: 1 },
      ],
      { duration: 500, easing: "cubic-bezier(.34,1.56,.64,1)" },
    );
  }, [step, reduced]);

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col items-center justify-center gap-[18px] supports-[height:100dvh]:min-h-[calc(100dvh-140px)]">
      <p className="text-[15px] text-play-muted">Letra "{round.letter}"</p>
      <BadgeBox>
        <LetterBadge ref={badgeRef} word={finished}>
          {finished ? "¡Ya!" : COUNT_STEPS[step]}
        </LetterBadge>
      </BadgeBox>
    </div>
  );
}
