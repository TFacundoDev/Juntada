import type { CSSProperties } from "react";
import { inkOn } from "@juntada/color-correcto-scoring";
import { chipDelay, tileDelay, type PaletteRow as Row } from "../../utils/final";

/** Una ronda de la paleta: el color real grande y la grilla con el de cada jugador. */
export function PaletteRow({ row, index }: { row: Row; index: number }) {
  return (
    <div className="flex items-center gap-2.5">
      <div
        style={{ "--tile": row.target, "--tile-ink": inkOn(row.target), "--d": `${tileDelay(index)}ms` } as CSSProperties}
        className="flex size-[74px] flex-none items-end rounded-[18px] bg-(--tile) p-1.5 text-[11px] font-extrabold text-(--tile-ink) shadow-[0_10px_24px_-10px_rgba(0,0,0,.6)] animate-cc-tile-in [animation-delay:var(--d)] motion-reduce:animate-none"
      >
        R{index + 1}
      </div>
      <div className="grid flex-1 grid-cols-4 gap-1.5">
        {row.cells.map((c, i) => (
          <div
            key={c.id}
            style={{ "--cell": c.guess, "--cell-ink": inkOn(c.guess), "--d": `${chipDelay(index, i)}ms` } as CSSProperties}
            className="flex h-11 min-w-0 flex-col justify-end rounded-[10px] bg-(--cell) px-[5px] py-[3px] text-[10px] font-extrabold text-(--cell-ink) shadow-[inset_0_0_0_1px_rgba(255,255,255,.12)] animate-cc-chip-in [animation-delay:var(--d)] motion-reduce:animate-none"
          >
            <span className="truncate">{c.name}</span>
            <span className="tabular-nums">{c.score.toFixed(1)}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
