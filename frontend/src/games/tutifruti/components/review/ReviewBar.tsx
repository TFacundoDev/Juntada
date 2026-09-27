import { useEffect, useRef } from "react";
import clsx from "clsx";
import { StickyActionBar } from "../../../../components/setup/StickyActionBar";
import { PrimaryButton } from "../../../../components/game-kit/PrimaryButton";
import { avatarColor } from "../../../../components/ui/Avatar";
import { useTutifrutiSfxContext } from "../../hooks/tutifrutiSfxContext";
import { unvotedNote } from "../../utils/review";

export interface ConfirmDot {
  id: string;
  name: string;
  confirmed: boolean;
}

/**
 * Barra de abajo de la revisión (.rev-bar de la referencia), sticky como
 * último elemento del flujo: el aviso de palabras sin votos, quiénes ya
 * confirmaron y el botón de confirmar.
 */
export function ReviewBar({
  unvoted,
  players,
  iConfirmed,
  animate,
  onConfirm,
}: {
  unvoted: number;
  players: readonly ConfirmDot[];
  iConfirmed: boolean;
  animate: boolean;
  onConfirm: () => void;
}) {
  return (
    <StickyActionBar
      placement="flow"
      className="-mx-4 bg-[linear-gradient(transparent,var(--jt-bg)_30%)] px-4 pt-2.5 pb-[calc(14px+env(safe-area-inset-bottom))] @min-tf-tablet:px-[max(16px,calc(50%-264px))] landscape-short:m-0 landscape-short:mt-auto landscape-short:flex landscape-short:items-center landscape-short:gap-2.5 landscape-short:self-end landscape-short:bg-none landscape-short:px-0 landscape-short:pt-1.5 landscape-short:pb-2.5"
    >
      <p aria-live="polite" className="mb-1.5 min-h-4 text-center text-xs font-semibold text-play-warn landscape-short:hidden">
        {iConfirmed ? "" : unvotedNote(unvoted)}
      </p>
      <div className="mb-2 flex items-center justify-center gap-1.5 text-xs font-bold text-play-muted landscape-short:m-0 landscape-short:rounded-full landscape-short:bg-[rgba(23,19,41,0.95)] landscape-short:px-2.5 landscape-short:py-1">
        Confirmaron:
        {players.map(p => (
          <ConfirmedDot key={p.id} name={p.name} confirmed={p.confirmed} animate={animate} />
        ))}
      </div>
      <PrimaryButton
        weight="bold"
        onClick={onConfirm}
        disabled={iConfirmed}
        className="landscape-short:w-auto landscape-short:px-4 landscape-short:py-2.5 landscape-short:whitespace-nowrap"
      >
        {iConfirmed ? "Confirmaste · esperando al resto" : "Confirmar revisión"}
      </PrimaryButton>
    </StickyActionBar>
  );
}

// Un punto por jugador: se prende y salta cuando confirma.
function ConfirmedDot({ name, confirmed, animate }: { name: string; confirmed: boolean; animate: boolean }) {
  const sfx = useTutifrutiSfxContext();
  const ref = useRef<HTMLSpanElement>(null);
  const was = useRef(confirmed);
  useEffect(() => {
    if (confirmed && !was.current && animate) {
      sfx.play("pop");
      ref.current?.animate?.([{ transform: "scale(1.4)" }, { transform: "none" }], { duration: 300 });
    }
    was.current = confirmed;
  }, [confirmed, animate, sfx]);
  return (
    <span
      ref={ref}
      title={name}
      aria-label={`${name}: ${confirmed ? "confirmó" : "todavía no confirmó"}`}
      role="img"
      className={clsx(
        "grid size-[22px] place-items-center rounded-full text-[10px] font-extrabold text-tf-avatar-ink transition-opacity duration-300",
        confirmed ? "opacity-100 shadow-[0_0_0_2px_var(--color-play-mint)]" : "opacity-30",
      )}
      // Color del avatar del jugador (runtime).
      style={{ background: avatarColor(name) }}
    >
      {name.charAt(0).toUpperCase()}
    </span>
  );
}
