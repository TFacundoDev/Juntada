import { memo, type CSSProperties } from "react";
import clsx from "clsx";
import { colorName, hexToHsl } from "@juntada/color-correcto-scoring";
import { Avatar } from "../../../../components/ui/Avatar";
import { useCountUp } from "../../hooks/useCountUp";
import { formatPoints } from "../../utils/result";
import { TOTAL_COUNT_MS } from "../../utils/revealTimeline";
import type { ResultPlayer } from "../../types/result";

interface ResultRowProps {
  player: ResultPlayer;
  target: string;
  mine: boolean;
  pressed: boolean;
  /** Ya se sumó la ronda (+puntos visibles y total contando). */
  counted: boolean;
  animate: boolean;
  onCount?: () => void;
  /** undefined mientras se revela: la fila todavía no elige a quién mirar. */
  onSelect?: (id: string) => void;
  rowRef: (el: HTMLElement | null) => void;
}

const ROW = "flex w-full items-center gap-2.5 rounded-[14px] border bg-cc-card px-3 py-[9px] text-left font-[inherit] text-[inherit]";

/** Una fila de la tabla: avatar, mini comparación real | suyo, nombre, color, +puntos y total. */
export const ResultRow = memo(function ResultRow({
  player,
  target,
  mine,
  pressed,
  counted,
  animate,
  onCount,
  onSelect,
  rowRef,
}: ResultRowProps) {
  const total = useCountUp(counted ? player.after : player.before, counted && animate ? TOTAL_COUNT_MS : 0, onCount);
  const guessed = player.guess != null && player.score != null;

  const body = (
    <>
      <Avatar name={player.name} size={30} />
      {guessed ? (
        <span
          aria-hidden="true"
          style={{ "--real": target, "--guess": player.guess } as CSSProperties}
          className="flex h-[30px] w-[52px] flex-none overflow-hidden rounded-[9px] shadow-[inset_0_0_0_1px_rgba(255,255,255,.2)]"
        >
          <i className="flex-1 bg-(--real) shadow-[inset_-1px_0_0_rgba(255,255,255,.7)]" />
          <i className="flex-1 bg-(--guess)" />
        </span>
      ) : (
        <span aria-hidden="true" className="h-[30px] w-[52px] flex-none rounded-[9px] border border-dashed border-white/20" />
      )}
      <span className="min-w-0 flex-1 font-bold">
        <span className="block truncate">{player.name}</span>
        <span className="mt-px block text-[11.5px] font-bold text-cc-muted">
          {guessed ? colorName(hexToHsl(player.guess!)) : "no eligió"}
        </span>
      </span>
      {/* En celular chico, +puntos va debajo del total para dejarle lugar al nombre. */}
      <span className="flex items-center gap-2.5 @max-[320px]:flex-col @max-[320px]:items-end @max-[320px]:gap-0">
        <span
          className={clsx(
            "text-[13px] font-extrabold text-cc-ok tabular-nums",
            !counted ? "opacity-0" : animate ? "animate-cc-gain motion-reduce:animate-none" : "opacity-100",
          )}
        >
          +{formatPoints(player.score ?? 0)}
        </span>
        <span className="min-w-[62px] text-right text-[19px] font-extrabold tabular-nums @max-[320px]:min-w-0">{formatPoints(total)}</span>
      </span>
    </>
  );

  if (!guessed)
    return (
      <div ref={rowRef} className={clsx(ROW, mine ? "border-cc-ok-line" : "border-cc-card-border")}>
        {body}
      </div>
    );

  return (
    <button
      ref={rowRef}
      type="button"
      aria-pressed={pressed}
      aria-label={`Ver la comparación de ${player.name}: ${formatPoints(player.score!)} puntos`}
      onClick={() => onSelect?.(player.id)}
      className={clsx(
        ROW,
        "cursor-pointer transition-[border-color,background-color] duration-200 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white",
        pressed ? "border-white bg-white/9" : mine ? "border-cc-ok-line" : "border-cc-card-border",
      )}
    >
      {body}
    </button>
  );
});
