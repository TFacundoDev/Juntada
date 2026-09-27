import clsx from "clsx";
import { useCountdownSeconds } from "../../../../components/game-kit/hooks/useCountdownSeconds";

const CHIP = "rounded-full border px-2.5 py-1 text-xs font-bold whitespace-nowrap";

/** "Revisión", la cuenta regresiva (roja en los últimos 10 s) y si es anónima o con autores. */
export function ReviewHeader({ reviewEnd, showAuthor }: { reviewEnd: number | null; showAuthor: boolean }) {
  const { secs } = useCountdownSeconds(reviewEnd);
  const low = secs <= 10;
  return (
    <div className="mt-1.5 mb-3 flex flex-wrap items-center gap-2">
      <span className="flex-1 font-unbounded text-xl font-extrabold">Revisión</span>
      {reviewEnd !== null && (
        <span
          role="timer"
          aria-label={`Quedan ${secs} segundos para revisar`}
          className={clsx(
            CHIP,
            "bg-play-card",
            low ? "border-[rgba(226,75,74,0.5)] text-play-danger" : "border-[rgba(93,202,165,0.4)] text-play-mint",
          )}
        >
          ⏱ {secs}s
        </span>
      )}
      <span className={clsx(CHIP, "border-play-card-border bg-play-card text-play-muted")}>{showAuthor ? "Con autores" : "Anónima"}</span>
    </div>
  );
}
