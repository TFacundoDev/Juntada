import clsx from "clsx";
import { createPortal } from "react-dom";
import { PrimaryButton } from "../../../../components/game-kit/PrimaryButton";
import { useScreenLeaving } from "../../../../components/game-kit/ScreenSwap";

interface Action {
  label: string;
  onClick: () => void;
  disabled?: boolean;
}

interface ResultActionsProps {
  /** null = no puedo avanzar (invitado online): se muestra `waiting`. */
  next: Action | null;
  /** Acción menor al lado de la principal (ej. "Terminar" del anfitrión). */
  secondary?: Action | null;
  waiting?: string;
  shown: boolean;
  animate: boolean;
}

/**
 * La acción principal abajo de todo, como en los demás juegos: una barra fija
 * al pie de la pantalla (StickyActionBar no sirve tal cual: su ancho es el de
 * 480 px y acá, en compu, tiene que ocupar las dos columnas del resultado).
 * Va por portal: ScreenSwap anima `transform`, que atraparía el `fixed`.
 * Por eso tampoco hereda el desvanecido de la pantalla: se apaga sola
 * mientras ScreenSwap la saca. El contenido deja lugar con ACTIONS_CLEARANCE.
 */
export function ResultActions({ next, secondary, waiting, shown, animate }: ResultActionsProps) {
  const leaving = useScreenLeaving();
  return createPortal(
    <div
      className={clsx(
        "fixed inset-x-0 bottom-0 z-[var(--jt-z-sticky-bar,10)] bg-[linear-gradient(transparent,var(--color-cc-bg)_24%)] px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]",
        !shown && "invisible",
        shown && animate && "animate-cc-fade-fast motion-reduce:animate-none",
        leaving && "pointer-events-none opacity-0 transition-opacity duration-200 motion-reduce:transition-none",
      )}
    >
      {/* Mismo ancho que el contenido del juego (jt-round-wrap-wide menos su padding). */}
      <div className="mx-auto max-w-[448px] min-[1024px]:max-w-[1008px]">
        {next ? (
          <div className="flex gap-2">
            {secondary && (
              <button
                type="button"
                onClick={secondary.onClick}
                className="shrink-0 cursor-pointer rounded-[14px] border border-cc-card-border bg-cc-card px-4 font-figtree text-sm font-bold text-cc-muted"
              >
                {secondary.label}
              </button>
            )}
            <PrimaryButton onClick={next.onClick} disabled={next.disabled}>
              {next.label}
            </PrimaryButton>
          </div>
        ) : (
          waiting && <p className="m-0 py-2 text-center text-sm text-cc-muted">{waiting}</p>
        )}
      </div>
    </div>,
    document.body,
  );
}

/** Espacio que deja el contenido al pie para que la barra no tape lo último (88 px, como STICKY_ACTION_BAR_CLEARANCE). */
export const ACTIONS_CLEARANCE = "pb-22";
