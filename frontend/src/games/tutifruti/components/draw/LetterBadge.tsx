import { forwardRef, type ReactNode } from "react";
import clsx from "clsx";

/**
 * Insignia circular violeta con la letra (.badge de la referencia): 190px,
 * 240px desde 1000px de contenedor. La usan la revelación de la letra y la
 * cuenta 3-2-1 de RoundIntro.
 */
export const LetterBadge = forwardRef<HTMLDivElement, { children: ReactNode; word?: boolean }>(function LetterBadge(
  { children, word = false },
  ref,
) {
  return (
    <div
      ref={ref}
      className="absolute inset-0 grid place-items-center rounded-full border-[3px] border-white/35 bg-[radial-gradient(circle_at_35%_30%,var(--color-tf-badge-light),var(--color-play-accent-deep)_55%,var(--color-tf-badge-dark))] shadow-[0_0_0_8px_rgba(127,119,221,0.18),0_0_80px_-6px_var(--color-play-accent),inset_0_-10px_30px_rgba(0,0,0,0.35)]"
    >
      <span
        className={clsx(
          "font-unbounded leading-none font-extrabold text-white [text-shadow:0_4px_0_rgba(0,0,0,0.25),0_0_30px_rgba(255,255,255,0.5)]",
          // Una palabra ("¡Ya!" de la cuenta 3-2-1) no entra al tamaño de una letra.
          word ? "text-[40px]" : "text-[100px] @min-[1000px]:text-[128px]",
        )}
      >
        {children}
      </span>
    </div>
  );
});

/** Caja del tamaño de la insignia, para apilar anillos y letras que salen disparadas encima. */
export function BadgeBox({ children }: { children: ReactNode }) {
  return <div className="relative mx-auto size-[190px] @min-[1000px]:size-60">{children}</div>;
}
