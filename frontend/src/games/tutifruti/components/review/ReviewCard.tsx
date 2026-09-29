import type { ReactNode, Ref } from "react";
import clsx from "clsx";
import type { TutifrutiCategory } from "../../types/roundView";

const PAGE_BUTTON =
  "size-[34px] cursor-pointer rounded-[10px] border border-play-card-border bg-play-card text-lg leading-none disabled:cursor-default disabled:opacity-30 @min-tf-tablet:hidden";

/**
 * Una categoría de la revisión (.rcard de la referencia). En celular se ve
 * una por vez, con ‹ ›, "k/N" y puntitos de página; desde 700px se ven todas
 * y eso se esconde.
 */
export function ReviewCard({
  category,
  index,
  count,
  active,
  cardRef,
  onPrev,
  onNext,
  children,
}: {
  category: TutifrutiCategory;
  index: number;
  count: number;
  active: boolean;
  cardRef: Ref<HTMLElement>;
  onPrev: () => void;
  onNext: () => void;
  children: ReactNode;
}) {
  return (
    <section
      ref={cardRef}
      aria-label={category.label}
      className={clsx(
        "rounded-[18px] border border-play-card-border bg-play-surface p-3 @min-tf-tablet:block",
        active ? "block" : "hidden",
      )}
    >
      <div className="mb-2.5 flex items-center gap-2">
        <button type="button" className={PAGE_BUTTON} onClick={onPrev} disabled={index === 0} aria-label="Categoría anterior">
          ‹
        </button>
        <span className="flex-1 font-unbounded text-[13px] font-extrabold @min-tf-tablet:text-base">
          {category.icon ? `${category.icon} ` : ""}
          {category.label}
        </span>
        <span className="text-xs font-bold text-play-muted">
          {index + 1}/{count}
        </span>
        <button type="button" className={PAGE_BUTTON} onClick={onNext} disabled={index === count - 1} aria-label="Categoría siguiente">
          ›
        </button>
      </div>
      <div className="flex flex-col gap-2">{children}</div>
      <div className="mt-2.5 flex justify-center gap-[5px] @min-tf-tablet:hidden" aria-hidden="true">
        {Array.from({ length: count }, (_, k) => (
          <i
            key={k}
            className={clsx("block size-[7px] rounded-full", k === index ? "bg-play-accent-strong" : "bg-[rgba(127,119,221,0.25)]")}
          />
        ))}
      </div>
    </section>
  );
}
