import { allCategoriesText } from "../../utils/writing";
import { CountdownClock } from "./CountdownClock";

/**
 * Cabecera de la escritura (.wtop de la referencia): la letra en su insignia
 * chica, qué hay que hacer y el reloj. En celular queda pegada arriba al
 * scrollear; desde 1000px va en columna dentro de la barra lateral; en
 * celular horizontal se achica y pierde el texto.
 */
export function WritingHeader({
  letter,
  categoryCount,
  endMode,
  timerEnd,
  totalSeconds,
}: {
  letter: string;
  categoryCount: number;
  endMode: "timer" | "basta";
  timerEnd: number | null;
  totalSeconds: number;
}) {
  return (
    <div className="sticky top-[var(--jt-content-pad-top)] z-[4] flex items-center gap-3 bg-[linear-gradient(var(--jt-bg)_80%,transparent)] pt-1.5 pb-2.5 @min-tf-compu:static @min-tf-compu:flex-col @min-tf-compu:gap-2.5 @min-tf-compu:bg-none @min-tf-compu:p-0 @min-tf-compu:text-center landscape-short:pt-0.5 landscape-short:pb-1.5">
      <div className="grid size-[58px] flex-none place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,var(--color-tf-badge-light),var(--color-play-accent-deep)_60%,var(--color-tf-badge-dark))] shadow-[0_0_24px_-6px_var(--color-play-accent)] @min-tf-compu:size-[110px] landscape-short:size-11">
        <span className="font-unbounded text-[30px] font-extrabold text-white @min-tf-compu:text-[58px] landscape-short:text-[22px]">
          {letter}
        </span>
      </div>
      <p className="m-0 flex-1 text-[13px] leading-[1.35] text-play-muted landscape-short:hidden">
        Todas con <b className="text-play-ink">{letter}</b>.{" "}
        {endMode === "basta" ? (
          <>
            Completá {allCategoriesText(categoryCount)} y cantá <b className="text-play-ink">¡Basta!</b> antes que los demás.
          </>
        ) : (
          <>Completá {allCategoriesText(categoryCount)} antes de que se termine el tiempo.</>
        )}
      </p>
      {timerEnd !== null && <CountdownClock timerEnd={timerEnd} totalSeconds={totalSeconds} />}
    </div>
  );
}
