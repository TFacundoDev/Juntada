import type { CSSProperties } from "react";
import clsx from "clsx";

/**
 * El color a memorizar: círculo con brillo del propio color y sombra. Entra
 * desde escala 0,2 y, al esconderse, se achica, se desenfoca y desaparece.
 */
export function Orb({ color, hiding, animateIn }: { color: string; hiding: boolean; animateIn: boolean }) {
  return (
    <div
      data-testid="target-orb"
      aria-hidden="true"
      style={{ "--orb": color } as CSSProperties}
      className={clsx(
        "aspect-square w-[min(76vw,320px)] self-center rounded-full bg-(--orb)",
        // Celular horizontal: al costado, del alto que haya.
        "landscape-short:col-start-2 landscape-short:row-span-2 landscape-short:row-start-1 landscape-short:w-[min(62dvh,320px)]",
        "shadow-[0_0_0_1px_rgba(255,255,255,.3)_inset,0_0_120px_-10px_var(--orb),0_30px_80px_-20px_rgba(0,0,0,.6)]",
        hiding ? "animate-cc-orb-out motion-reduce:animate-none" : animateIn && "animate-cc-orb-in motion-reduce:animate-none",
      )}
    />
  );
}
