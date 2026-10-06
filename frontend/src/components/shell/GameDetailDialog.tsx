import { useState } from "react";
import clsx from "clsx";
import type { GameDef } from "../../games/gameTypes";
import { isUnderMaintenance } from "../../games/maintenance";
import { PICKER_META } from "../../games/pickerMeta";
import { Btn } from "../ui/Btn";
import { CloseIcon } from "../ui/icons";
import { DialogFrame } from "../dialogs/DialogFrame";
import { GameRules } from "./GameRules";

interface GameDetailDialogProps {
  game: GameDef;
  onStart: () => void;
  onClose: () => void;
}

const CATEGORY_LABEL: Record<string, string> = {
  destacados: "Destacado",
  rapidos: "Juego rápido",
  palabras: "Palabras e ingenio",
  fiesta: "Para la previa",
  equipos: "Por equipos",
  tematicos: "Con su propia temática",
  otros: "Más juegos",
};

const TITLE_ID = "jt-detail-title-label";

// Botones circulares sobre la miniatura (cerrar y "¿cómo se juega?"), mismo
// lenguaje que los íconos redondos del navbar de la partida en curso. El
// agrandado al hover/press lo pone DialogFrame para todos sus botones.
const ICON_BTN =
  "absolute top-3 z-[2] flex size-8 cursor-pointer items-center justify-center rounded-full border border-[rgba(255,255,255,0.18)] bg-[rgba(15,12,29,0.55)] text-white backdrop-blur-[6px] transition-[transform,filter] duration-150 ease-[ease] hover:brightness-125";

function HelpIcon() {
  return (
    <svg
      width={16}
      height={16}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      className="block"
    >
      <circle cx="12" cy="12" r="10" />
      <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3" />
      <line x1="12" y1="17" x2="12.01" y2="17" />
    </svg>
  );
}

/**
 * Se muestra al tocar la tarjeta de un juego en `GamePicker`, antes de
 * navegar de verdad a él — una parada de vista previa (título, arte,
 * descripción, botón de arrancar) para que elegir un juego no sea un
 * compromiso a ciegas de un solo toque una vez que el catálogo tiene varios.
 * El botón "¿Cómo se juega?" (mismo ícono/circulito que el navbar de la
 * partida en curso, ver AppHeader.tsx) abre las reglas ahí mismo, sin
 * primero tener que arrancar el juego para verlas.
 */
export function GameDetailDialog({ game, onStart, onClose }: GameDetailDialogProps) {
  const [showRules, setShowRules] = useState(false);
  const meta = PICKER_META[game.id];
  const hasRules = (game.rules?.length ?? 0) > 0;
  const blocked = isUnderMaintenance(game) || game.comingSoon;

  return (
    <>
      <DialogFrame
        onClose={onClose}
        titleId={TITLE_ID}
        maxWidth={400}
        padding={0}
        // maxWidth={400} llega inline y le ganaría a cualquier clase: el `!` deja que la
        // card crezca en pantallas grandes (en mobile se queda en 400).
        cardClassName="relative overflow-hidden rounded-3xl! min-[640px]:max-w-[480px]! min-[900px]:max-w-[560px]!"
      >
        <div
          className={clsx(
            "relative flex aspect-[16/10] items-center justify-center overflow-hidden bg-[radial-gradient(120%_90%_at_50%_0%,color-mix(in_srgb,var(--jt-accent,#7f77dd)_26%,transparent),transparent_70%)]",
            blocked && "opacity-60",
          )}
        >
          {game.backgroundImage ? (
            <img src={game.backgroundImage} alt={game.label} className="h-full w-full object-cover" />
          ) : game.logo ? (
            <img src={game.logo} alt={game.label} className="h-full w-full object-cover" />
          ) : (
            <span className="text-[56px]">{game.icon}</span>
          )}
          <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(to_top,var(--jt-surface,#171329)_0%,transparent_45%)]" />

          <button onClick={onClose} aria-label="Cerrar" className={clsx(ICON_BTN, "left-3")}>
            <CloseIcon size={16} />
          </button>
          {hasRules && (
            <button
              onClick={() => setShowRules(true)}
              aria-label="¿Cómo se juega?"
              title="¿Cómo se juega?"
              className={clsx(ICON_BTN, "right-3")}
            >
              <HelpIcon />
            </button>
          )}

          {meta && (
            <span className="absolute right-3 bottom-2.5 z-[2] rounded-full border border-[rgba(255,255,255,0.18)] bg-[rgba(15,12,29,0.55)] px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-[6px]">
              {meta.minutes}
            </span>
          )}
        </div>

        <div className="px-5 pt-[18px] pb-5 min-[900px]:px-7 min-[900px]:pt-6 min-[900px]:pb-7">
          <div className="mb-1.5 flex items-center justify-between gap-2.5">
            <h2 id={TITLE_ID} className="text-[21px] font-extrabold tracking-[-0.01em] text-jt-text min-[900px]:text-[26px]">
              {game.label}
            </h2>
            {game.category && (
              <span className="shrink-0 rounded-full border border-jt-accent-border-soft bg-jt-accent-soft px-2.5 py-1 text-[11px] font-bold whitespace-nowrap text-jt-accent-strong">
                {CATEGORY_LABEL[game.category] ?? game.category}
              </span>
            )}
          </div>

          {meta?.players && <p className="mb-2.5 text-[12.5px] font-bold text-jt-accent-strong min-[900px]:text-[14px]">{meta.players}</p>}

          <p className="mb-5 text-sm leading-[1.55] text-jt-muted-text min-[900px]:text-[15.5px]">{meta?.tagline ?? game.description}</p>

          {isUnderMaintenance(game) ? (
            <Btn disabled variant="ghost">
              En mantenimiento
            </Btn>
          ) : game.comingSoon ? (
            <Btn disabled variant="ghost">
              Más información próximamente
            </Btn>
          ) : (
            <Btn onClick={onStart} variant="success" className="jt-home-cta-btn">
              Jugar
            </Btn>
          )}
        </div>
      </DialogFrame>

      {showRules && <GameRules rules={game.rules} onClose={() => setShowRules(false)} />}
    </>
  );
}
