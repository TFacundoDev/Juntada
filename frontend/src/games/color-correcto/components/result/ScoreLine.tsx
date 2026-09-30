import clsx from "clsx";

/** La nota grande en serif con "/ 10" y, debajo, el veredicto. */
export function ScoreLine({
  value,
  verdict,
  bumpKey,
  verdictKey,
  verdictAnimation,
}: {
  value: number;
  verdict: string | null;
  /** Cambia cuando la nota tiene que rebotar. */
  bumpKey: number;
  verdictKey: string;
  verdictAnimation: string | null;
}) {
  return (
    <>
      <div className="flex items-baseline justify-center gap-2.5">
        <span
          key={bumpKey}
          className={clsx(
            "font-instrument text-[72px] leading-none tabular-nums @min-cc-compu:text-[88px]",
            bumpKey > 0 && "animate-cc-score-bump motion-reduce:animate-none",
          )}
        >
          {value.toFixed(2)}
        </span>
        <span className="text-xl text-cc-muted">/ 10</span>
      </div>
      <div key={verdictKey} className={clsx("mt-0.5 mb-3.5 min-h-9 text-center font-instrument text-[30px] italic", verdictAnimation)}>
        {verdict}
      </div>
    </>
  );
}
