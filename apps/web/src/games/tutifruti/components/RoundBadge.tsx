import { MuteButton } from "../../../components/game-kit/MuteButton";
import { useTutifrutiSfxContext } from "../hooks/tutifrutiSfxContext";
import type { TutifrutiRoundState } from "../types/roundView";

/**
 * Fila superior de cada fase online: "Ronda N / T" con el estilo de pastilla
 * de la referencia (el título del juego no va: ya está en la navbar) y el
 * botón de silencio a la derecha, como en su cabecera.
 */
export function RoundBadge({ round }: { round: TutifrutiRoundState }) {
  const sfx = useTutifrutiSfxContext();
  return (
    <div className="mb-2 flex items-center gap-2.5">
      {round.tiebreak ? (
        <span className="rounded-full border border-play-card-border px-2 py-0.5 text-[11px] whitespace-nowrap text-play-muted">
          {round.tiebreak.attempt > 1 ? `Desempate ${round.tiebreak.attempt}` : "Desempate"}
        </span>
      ) : (
        round.totalRounds > 0 && (
          <span className="rounded-full border border-play-card-border px-2 py-0.5 text-[11px] whitespace-nowrap text-play-muted">
            Ronda {round.roundNumber} / {round.totalRounds}
          </span>
        )
      )}
      <span className="flex-1" />
      <MuteButton muted={sfx.muted} onToggle={sfx.toggleMuted} size="md" />
    </div>
  );
}
