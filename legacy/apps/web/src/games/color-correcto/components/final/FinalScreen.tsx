import { useEffect, useState, type ReactNode } from "react";
import { useAnimationGate } from "../../../../components/game-kit/hooks/useAnimationGate";
import { usePrefersReducedMotion } from "../../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useColorCorrectoSfxContext } from "../../hooks/colorCorrectoSfxContext";
import { finalSubtitle, finalTitle, winnersOf, type FinalPlayer, type PaletteRow as Row } from "../../utils/final";
import { Confetti } from "../result/Confetti";
import { PaletteRow } from "./PaletteRow";
import { ACTIONS_CLEARANCE } from "../result/ResultActions";
import clsx from "clsx";

// Lo que espera el festejo, para que empiece con la paleta ya a medio armar.
const CELEBRATE_AFTER_MS = 900;

interface FinalScreenProps {
  players: FinalPlayer[];
  rows: Row[];
  /** null en local: ahí siempre se festeja al que ganó. */
  meId: string | null;
  action: ReactNode;
}

/** Cierre de la partida: quién ganó y la paleta de todas las rondas. */
export function FinalScreen({ players, rows, meId, action }: FinalScreenProps) {
  const sfx = useColorCorrectoSfxContext();
  const canAnimate = useAnimationGate();
  const reduced = usePrefersReducedMotion();
  const [confetti, setConfetti] = useState<string[] | null>(null);
  const winners = winnersOf(players);
  const celebrate = meId == null || winners.some(w => w.id === meId);

  useEffect(() => {
    if (!canAnimate()) return;
    const id = setTimeout(() => {
      if (!celebrate) return sfx.play("verdict", 6);
      sfx.play("fanfare");
      if (!reduced) setConfetti([...rows.map(r => r.target), "#fff"]);
    }, CELEBRATE_AFTER_MS);
    return () => clearTimeout(id);
    // Una sola vez, al llegar al final.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      aria-label="Final de la partida"
      className={clsx(ACTIONS_CLEARANCE, "text-center @min-cc-compu:mx-auto @min-cc-compu:max-w-[760px]")}
    >
      {confetti && <Confetti colors={confetti} />}
      <h2 className="mt-2.5 mb-0.5 font-instrument text-[46px] leading-none font-normal">{finalTitle(winners, meId)}</h2>
      <p className="mt-0 mb-[18px] text-cc-muted">{finalSubtitle(winners[0]?.total ?? 0, rows.length)}</p>
      <div className="mb-[18px] flex flex-col gap-3 text-left">
        {rows.map((row, i) => (
          <PaletteRow key={i} row={row} index={i} />
        ))}
      </div>
      {action}
    </section>
  );
}
