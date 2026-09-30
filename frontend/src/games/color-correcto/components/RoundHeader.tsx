import { MuteButton } from "../../../components/game-kit/MuteButton";
import { useColorCorrectoSfxContext } from "../hooks/colorCorrectoSfxContext";
import { roundLabel, type RoundInfo } from "../utils/roundText";

/** "Ronda N/M" (o "Ronda N" en sin fin) y el silencio, arriba de toda pantalla de juego. */
export function RoundHeader({ round }: { round: RoundInfo | null }) {
  const sfx = useColorCorrectoSfxContext();
  return (
    <div className="flex items-center justify-end gap-2.5 pb-1.5 pt-1">
      {round && <span className="text-[13px] font-bold text-cc-fg-soft">{roundLabel(round)}</span>}
      {/* El botón usa la paleta oscura compartida: sobre un color claro se
          apoya en la misma pastilla de vidrio que el panel para seguir leyéndose. */}
      <span className="rounded-[10px] bg-cc-panel">
        <MuteButton muted={sfx.muted} onToggle={sfx.toggleMuted} size="md" />
      </span>
    </div>
  );
}
