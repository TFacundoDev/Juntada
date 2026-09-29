import { useLayoutEffect, useRef } from "react";
import clsx from "clsx";
import type { PointsKind, WordChip } from "../../utils/results";

export const SECTION_LABEL = "mt-1 mb-2 text-xs font-bold tracking-[0.05em] text-play-accent uppercase";

const CHIP: Record<PointsKind, string> = {
  uni: "border-[rgba(226,196,74,0.7)] shadow-[0_0_16px_-4px_var(--color-play-warn)] [&_b]:text-play-warn",
  half: "border-play-card-border [&_b]:text-tf-orange",
  zero: "border-play-card-border opacity-55 [&_b]:text-play-muted [&_.cw]:line-through",
  normal: "border-play-card-border [&_b]:text-play-mint",
};

/**
 * "Tus palabras" (.chips de la referencia): cada palabra con su ícono y los
 * puntos que sumó; entran con rebote de a una cada 90ms.
 */
export function MyWordChips({ chips, animate }: { chips: WordChip[]; animate: boolean }) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  useLayoutEffect(() => {
    if (!animate) return;
    refs.current.forEach((el, i) =>
      el?.animate?.(
        [
          { opacity: 0, transform: "scale(.6) translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 300, delay: i * 90, easing: "cubic-bezier(.34,1.56,.64,1)", fill: "backwards" },
      ),
    );
    // Solo al mostrarse los resultados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      <div className={SECTION_LABEL}>Tus palabras</div>
      <div className="mb-4 flex flex-wrap gap-1.5">
        {chips.length === 0 ? (
          <div className={clsx("flex items-center gap-1.5 rounded-[10px] border bg-play-card px-[9px] py-1.5 text-sm", CHIP.zero)}>
            <span className="cw">No escribiste nada</span>
          </div>
        ) : (
          chips.map((c, i) => (
            <div
              key={c.category.id}
              ref={el => {
                refs.current[i] = el;
              }}
              className={clsx("flex items-center gap-1.5 rounded-[10px] border bg-play-card px-[9px] py-1.5 text-sm", CHIP[c.kind])}
            >
              <span aria-hidden="true">{c.category.icon}</span>
              <span className="cw min-w-0 wrap-anywhere">{c.word}</span>
              <b className="font-unbounded text-xs">+{c.points}</b>
            </div>
          ))
        )}
      </div>
    </>
  );
}
