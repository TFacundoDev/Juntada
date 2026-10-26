import { useLayoutEffect, useRef } from "react";
import clsx from "clsx";
import type { MatrixRow, PointsKind } from "../../utils/results";
import type { TutifrutiCategory } from "../../types/roundView";

const BADGE: Record<PointsKind, string> = {
  uni: "bg-[rgba(226,196,74,0.2)] text-play-warn",
  normal: "bg-[rgba(93,202,165,0.18)] text-play-mint",
  half: "bg-[rgba(239,159,39,0.18)] text-tf-orange",
  zero: "bg-white/[0.06] text-play-muted",
};
const TD = "bg-white/[0.03] px-2 py-1.5 align-top";

/**
 * "Todas las respuestas" (details.all + table.mx de la referencia): jugadores
 * × categorías con la palabra y sus puntos, y el total de la ronda. En celular
 * arranca plegada y scrollea en horizontal con la primera columna fija;
 * desde compu está siempre abierta.
 */
export function AnswersMatrix({
  categories,
  rows,
  wide,
  animate,
}: {
  categories: readonly TutifrutiCategory[];
  rows: MatrixRow[];
  wide: boolean;
  animate: boolean;
}) {
  const rowRefs = useRef<(HTMLTableRowElement | null)[]>([]);
  useLayoutEffect(() => {
    if (!animate) return;
    rowRefs.current.forEach((el, i) =>
      el?.animate?.(
        [
          { opacity: 0, transform: "translateY(8px)" },
          { opacity: 1, transform: "none" },
        ],
        { duration: 300, delay: 300 + i * 80, fill: "backwards" },
      ),
    );
    // Solo al mostrarse los resultados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <details
      // Abierta desde compu (y sin poder plegarla); en celular arranca cerrada.
      key={wide ? "wide" : "narrow"}
      open={wide}
      className="group mb-4 rounded-[14px] border border-play-card-border bg-play-card @min-tf-compu:border-0 @min-tf-compu:bg-transparent"
    >
      <summary className="flex cursor-pointer list-none items-center gap-2 px-3.5 py-3 text-sm font-bold after:ml-auto after:transition-transform after:duration-200 after:content-['▾'] group-open:after:rotate-180 [&::-webkit-details-marker]:hidden @min-tf-compu:pointer-events-none @min-tf-compu:px-0 @min-tf-compu:pt-0 @min-tf-compu:pb-2 @min-tf-compu:text-xs @min-tf-compu:tracking-[0.05em] @min-tf-compu:text-play-accent @min-tf-compu:uppercase @min-tf-compu:after:hidden">
        Todas las respuestas
      </summary>
      <div className="tf-scrollbar overflow-x-auto px-2 pb-2.5 @min-tf-compu:p-0">
        <table className="w-full min-w-[560px] border-separate border-spacing-x-0 border-spacing-y-1.5 text-[13px]">
          <thead>
            <tr>
              <th className="px-2 py-1 text-left text-[11px] font-bold whitespace-nowrap text-play-muted">Jugador</th>
              {categories.map(c => (
                <th key={c.id} className="px-2 py-1 text-left text-[11px] font-bold whitespace-nowrap text-play-muted">
                  {c.icon} {c.label}
                </th>
              ))}
              <th className="px-2 py-1 text-right text-[11px] font-bold text-play-muted">Ronda</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr
                key={r.id}
                ref={el => {
                  rowRefs.current[i] = el;
                }}
              >
                <td className="sticky left-0 z-[1] rounded-l-[10px] bg-tf-sticky-cell px-2 py-1.5 align-top font-bold whitespace-nowrap">
                  {r.name}
                </td>
                {r.cells.map((cell, k) => (
                  <td key={categories[k].id} className={TD}>
                    {cell ? (
                      <>
                        <span className={clsx("block font-semibold wrap-anywhere", cell.kind === "zero" && "text-play-muted line-through")}>
                          {cell.word}
                        </span>
                        <span className={clsx("mt-0.5 inline-block rounded-md px-[5px] text-[11px] font-extrabold", BADGE[cell.kind])}>
                          {cell.kind === "uni" ? `★ ${cell.points}` : cell.points}
                        </span>
                      </>
                    ) : (
                      <span className="block font-normal text-play-muted italic">sin respuesta</span>
                    )}
                  </td>
                ))}
                <td className={clsx(TD, "rounded-r-[10px] text-right font-unbounded text-[13px]")}>+{r.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
