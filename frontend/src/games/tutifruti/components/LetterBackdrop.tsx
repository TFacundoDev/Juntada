import { useState, type CSSProperties } from "react";
import { LETTERS } from "@juntada/tutifruti-data";
import { buildBackdropLetters } from "../utils/backdropLetters";

/**
 * Letras gigantes y casi transparentes que suben girando detrás de todas las
 * pantallas del juego (#bgLetters de la referencia). Se sortean una vez por
 * montaje para que un re-render no las haga saltar. Decorativo: oculto para
 * lectores de pantalla y quieto con movimiento reducido.
 */
export function LetterBackdrop() {
  const [letters] = useState(() => buildBackdropLetters(LETTERS));
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[radial-gradient(ellipse_70%_50%_at_50%_35%,rgba(127,119,221,0.22),transparent_70%)]"
    >
      {letters.map((l, i) => (
        <span
          key={i}
          className="absolute font-unbounded font-extrabold text-play-accent opacity-[0.07] [text-shadow:0_0_18px_rgba(175,169,236,0.8)] animate-tf-drift motion-reduce:animate-none"
          // Valores sorteados por letra: no pueden ser clases estáticas.
          style={
            {
              left: `${l.left}%`,
              top: `${l.top}%`,
              fontSize: `${l.fontSize}px`,
              "--r0": `${l.rotateFrom}deg`,
              "--r1": `${l.rotateTo}deg`,
              animationDuration: `${l.durationSeconds}s`,
              animationDelay: `${l.delaySeconds}s`,
            } as CSSProperties
          }
        >
          {l.letter}
        </span>
      ))}
    </div>
  );
}
