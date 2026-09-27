import { SoundOffIcon, SoundOnIcon } from "../ui/icons";

interface MuteButtonProps {
  muted: boolean;
  onToggle: () => void;
}

/**
 * Botón de silencio de los juegos con sonido propio (Rayado Libre, Tutifruti).
 * La elección se recuerda por dispositivo en useGameAudio; acá solo se pinta
 * y se alterna. Usa la paleta oscura compartida (play-*).
 */
export function MuteButton({ muted, onToggle }: MuteButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={muted}
      aria-label={muted ? "Activar sonido" : "Silenciar sonido"}
      title={muted ? "Activar sonido" : "Silenciar sonido"}
      className="grid size-7 flex-none cursor-pointer place-items-center rounded-lg border border-play-card-border bg-play-card text-play-ink/80 hover:text-play-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-play-accent-strong"
    >
      <span aria-hidden="true" className="flex items-center justify-center">
        {muted ? <SoundOffIcon size={15} /> : <SoundOnIcon size={15} />}
      </span>
    </button>
  );
}
