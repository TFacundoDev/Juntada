import type { RefObject } from "react";
import type { CylinderSpin } from "../../hooks/useCylinderSpin";

// Máscara con los bordes que se desvanecen (.cyl-stage de la referencia).
const FADE_MASK = "[mask-image:linear-gradient(90deg,transparent,#000_22%,#000_78%,transparent)]";

/**
 * La ruleta: todas las letras en un cilindro 3D con un marco dorado sobre la
 * del frente. Solo pinta la estructura; tamaños por celda, giro y opacidades
 * los escribe useCylinderSpin según el ancho del contenedor.
 */
export function LetterCylinder({
  letters,
  spin,
  stageRef,
}: {
  letters: readonly string[];
  spin: CylinderSpin;
  stageRef: RefObject<HTMLDivElement>;
}) {
  return (
    <div
      ref={stageRef}
      aria-hidden="true"
      className={`relative h-[190px] w-full max-w-[900px] overflow-hidden [perspective:620px] @min-[1000px]:h-[260px] @min-[1000px]:[perspective:900px] ${FADE_MASK}`}
    >
      <div ref={spin.cylinderRef} className="absolute top-1/2 left-1/2 [transform-style:preserve-3d]">
        {letters.map((letter, i) => (
          <div
            key={letter}
            ref={el => {
              spin.cellRefs.current[i] = el;
            }}
            className="absolute grid place-items-center font-unbounded font-extrabold text-white [text-shadow:0_0_12px_rgba(175,169,236,0.9),0_0_30px_rgba(127,119,221,0.7)] data-[front]:text-tf-gold-light data-[front]:[text-shadow:0_0_14px_#fff,0_0_34px_var(--color-play-warn),0_0_60px_var(--color-tf-orange)]"
          >
            {letter}
          </div>
        ))}
      </div>
      <div
        ref={spin.frameRef}
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-2xl border-2 border-[rgba(226,196,74,0.55)] shadow-[0_0_30px_-6px_var(--color-play-warn),inset_0_0_20px_-8px_var(--color-play-warn)]"
      />
    </div>
  );
}
