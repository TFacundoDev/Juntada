import { useLayoutEffect, useRef, type ReactNode } from "react";
import clsx from "clsx";
import { Avatar } from "../../../../components/ui/Avatar";
import { useStandingsSequence } from "../../hooks/useStandingsSequence";
import type { StandingEntry } from "../../utils/results";
import { Confetti } from "./Confetti";

/**
 * Tabla de posiciones (.table de la referencia): posición, avatar, nombre,
 * "+puntos" y total; la mía con borde verde y la corona sobre el primero. La
 * usan los resultados de cada ronda (contando y reordenando) y la tabla final.
 * `onDone` avisa cuando terminó (para mostrar el botón de seguir).
 */
export function StandingsBoard({
  before,
  after,
  meId,
  counting,
  startDelayMs = 0,
  children,
}: {
  before: StandingEntry[];
  after: StandingEntry[];
  meId: string | undefined;
  counting: boolean;
  startDelayMs?: number;
  /** Lo que aparece debajo al terminar (el botón de seguir o el texto de espera). */
  children?: ReactNode;
}) {
  const { order, done, animated, counted, confetti, refs } = useStandingsSequence({ before, after, meId, counting, startDelayMs });
  // Lo de abajo (el botón de seguir) recién existe al terminar: antes no se
  // puede ni enfocar. Aparece con un fundido corto, como en la referencia.
  const afterRef = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (done && animated) afterRef.current?.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 300 });
  }, [done, animated]);

  return (
    <>
      <ol className="mb-4 flex flex-col gap-2" aria-label="Tabla de posiciones">
        {order.map((e, i) => (
          <li
            key={e.id}
            ref={el => {
              refs.rows.current[e.id] = el;
            }}
            className={clsx(
              "relative flex items-center gap-2.5 rounded-[14px] border bg-play-card px-3 py-2.5",
              e.id === meId ? "border-[rgba(93,202,165,0.5)]" : "border-play-card-border",
            )}
          >
            <span className="w-[18px] font-unbounded text-[13px] text-play-muted">{i + 1}</span>
            <span className="relative">
              <Avatar name={e.name} size={32} />
              <span
                aria-hidden="true"
                ref={el => {
                  refs.crowns.current[e.id] = el;
                }}
                className={clsx(
                  "absolute -top-4 left-1/2 -translate-x-1/2 text-base",
                  done && i === 0 && !animated ? "opacity-100" : "opacity-0",
                )}
              >
                👑
              </span>
            </span>
            <span className="flex-1 font-bold">{e.name}</span>
            {counting && (
              <span
                ref={el => {
                  refs.plus.current[e.id] = el;
                }}
                className={clsx("font-unbounded text-xs text-play-mint", counted ? "opacity-100" : "opacity-0")}
              >
                +{counted ? e.roundPoints : 0}
              </span>
            )}
            <span
              ref={el => {
                refs.totals.current[e.id] = el;
              }}
              className="min-w-[52px] text-right font-unbounded text-xl"
            >
              {/* Antes de sumar la ronda, el total anterior; después, el nuevo. */}
              {counted ? e.total : e.before}
            </span>
          </li>
        ))}
      </ol>
      {confetti && <Confetti />}
      {done && <div ref={afterRef}>{children}</div>}
    </>
  );
}
