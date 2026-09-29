import { useLayoutEffect, useRef } from "react";
import type { ResultPlayer } from "../../types/result";
import { REORDER_MS } from "../../utils/revealTimeline";
import { tableOrder } from "../../utils/result";
import { ResultRow } from "./ResultRow";

interface ResultTableProps {
  players: ResultPlayer[];
  target: string;
  meId: string | null;
  focus: string | null;
  counted: boolean;
  /** Ordenada por el total nuevo (con animación FLIP si `animate`). */
  reordered: boolean;
  animate: boolean;
  reduced: boolean;
  onCount?: () => void;
  onSelect?: (id: string) => void;
}

/** La tabla de la ronda: suma los puntos contando y después se reordena por el total nuevo. */
export function ResultTable({ players, target, meId, focus, counted, reordered, animate, reduced, onCount, onSelect }: ResultTableProps) {
  const rows = useRef(new Map<string, HTMLElement>());
  const lastTops = useRef(new Map<string, number>());
  const ordered = tableOrder(players, reordered ? "after" : "before");
  const orderKey = ordered.map(p => p.id).join(",");

  // FLIP: cada fila arranca donde estaba y se desliza a su lugar nuevo.
  useLayoutEffect(() => {
    const tops = new Map<string, number>();
    rows.current.forEach((el, id) => tops.set(id, el.getBoundingClientRect().top));
    if (animate) {
      rows.current.forEach((el, id) => {
        const dy = (lastTops.current.get(id) ?? tops.get(id)!) - tops.get(id)!;
        if (dy && typeof el.animate === "function")
          el.animate([{ transform: `translateY(${dy}px)` }, { transform: "none" }], {
            duration: reduced ? 1 : REORDER_MS,
            easing: "cubic-bezier(.5,0,.2,1)",
          });
      });
    }
    lastTops.current = tops;
  }, [orderKey, animate, reduced]);

  return (
    <div className="mb-3.5 flex flex-col gap-2">
      {ordered.map(p => (
        <ResultRow
          key={p.id}
          player={p}
          target={target}
          mine={p.id === meId}
          pressed={focus === p.id}
          counted={counted}
          animate={animate}
          onCount={onCount}
          onSelect={onSelect}
          rowRef={el => {
            if (el) rows.current.set(p.id, el);
            else rows.current.delete(p.id);
          }}
        />
      ))}
    </div>
  );
}
