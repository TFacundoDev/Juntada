import { useState, type ReactNode } from "react";
import clsx from "clsx";
import type { Hsl } from "@juntada/color-correcto-scoring";
import { useColorCorrectoSfxContext } from "../../hooks/colorCorrectoSfxContext";
import { CENTERED_COLUMN, SCREEN_HEIGHT } from "../../utils/layout";
import { ColorPicker } from "../ColorPicker";
import { ColorNameHeader } from "./ColorNameHeader";
import { GuessTimerPill } from "./GuessTimerPill";
import { RivalChips, type Rival } from "./RivalChips";

interface GuessScreenProps {
  value: Hsl;
  onChange: (next: Hsl) => void;
  /** Ya confirmó (en vivo o al reconectar): deslizadores bloqueados. */
  submitted: boolean;
  /** El hex que quedó enviado, si se conoce (reconexión). */
  lockedHex?: string | null;
  onConfirm: () => void;
  /** null = sin tiempo configurado (no hay reloj). */
  endsAt: number | null;
  /** Vacío en local: ahí no hay rivales en vivo. */
  rivals?: Rival[];
  /** Avisos debajo del panel (ej. alguien se desconectó). */
  footer?: ReactNode;
}

/**
 * Adivinar: todo el fondo toma el color que vas armando (lo pinta quien
 * monta la pantalla) y abajo, el panel de vidrio con los deslizadores y
 * "Es este".
 */
export function GuessScreen({ value, onChange, submitted, lockedHex, onConfirm, endsAt, rivals = [], footer }: GuessScreenProps) {
  const sfx = useColorCorrectoSfxContext();
  // Cada confirmación en vivo repite el rebote del panel (no al reconectar).
  const [bumps, setBumps] = useState(0);

  const confirm = () => {
    if (submitted) return;
    sfx.droneStop();
    sfx.play("confirm");
    sfx.vibrate(20);
    setBumps(n => n + 1);
    onConfirm();
  };

  return (
    <section
      aria-label="Recreá el color"
      className={clsx(
        SCREEN_HEIGHT,
        CENTERED_COLUMN,
        "relative flex flex-col justify-end pb-3.5",
        "landscape-short:grid landscape-short:grid-cols-[1fr_minmax(0,420px)] landscape-short:content-center landscape-short:items-center landscape-short:gap-x-5",
      )}
    >
      {endsAt != null && <GuessTimerPill endsAt={endsAt} />}
      <ColorNameHeader value={value} hex={lockedHex ?? undefined} />
      <RivalChips rivals={rivals} />
      <div className="animate-cc-panel-in motion-reduce:animate-none landscape-short:col-start-2 landscape-short:row-span-2 landscape-short:row-start-1">
        <div
          key={bumps}
          className={clsx(
            "rounded-3xl border border-white/14 bg-cc-panel px-4 pt-[18px] pb-4 landscape-short:pt-3 landscape-short:pb-3 text-white backdrop-blur-[18px] backdrop-saturate-[1.2]",
            bumps > 0 && "animate-cc-panel-bump motion-reduce:animate-none",
          )}
        >
          <ColorPicker value={value} onChange={onChange} disabled={submitted} />
          <button
            type="button"
            onClick={confirm}
            disabled={submitted}
            className="mt-0.5 w-full cursor-pointer rounded-2xl border-0 bg-white p-[15px] text-[17px] font-extrabold text-cc-ink-dark disabled:cursor-default disabled:opacity-55"
          >
            {submitted ? "Listo · esperando al resto" : "Es este"}
          </button>
        </div>
      </div>
      {footer}
    </section>
  );
}
