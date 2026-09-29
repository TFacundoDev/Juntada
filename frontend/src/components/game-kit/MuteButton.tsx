import clsx from "clsx";
import { SoundOffIcon, SoundOnIcon } from "../ui/icons";

// sm: el de la cabecera del chat de Rayado; md: `.icon-btn` de la referencia
// de Tutifruti (34px de alto, 38 de ancho mínimo, radio 10).
const SIZE = {
  sm: { box: "size-7 rounded-lg", icon: 15 },
  md: { box: "h-[34px] min-w-[38px] px-2.5 rounded-[10px]", icon: 15 },
} as const;

interface MuteButtonProps {
  muted: boolean;
  onToggle: () => void;
  size?: keyof typeof SIZE;
}

/**
 * Botón de silencio de los juegos con sonido propio (Rayado Libre, Tutifruti).
 * La elección se recuerda por dispositivo en useGameAudio; acá solo se pinta
 * y se alterna. Usa la paleta oscura compartida (play-*).
 */
export function MuteButton({ muted, onToggle, size = "sm" }: MuteButtonProps) {
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={muted}
      aria-label={muted ? "Activar sonido" : "Silenciar sonido"}
      title={muted ? "Activar sonido" : "Silenciar sonido"}
      className={clsx(
        SIZE[size].box,
        "grid flex-none cursor-pointer place-items-center border border-play-card-border bg-play-card text-play-ink/80 hover:text-play-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-play-accent-strong",
      )}
    >
      <span aria-hidden="true" className="flex items-center justify-center">
        {muted ? <SoundOffIcon size={SIZE[size].icon} /> : <SoundOnIcon size={SIZE[size].icon} />}
      </span>
    </button>
  );
}
