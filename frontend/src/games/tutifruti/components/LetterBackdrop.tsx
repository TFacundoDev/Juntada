import { useLayoutEffect, useRef, useState } from "react";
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
  const refs = useRef<(HTMLSpanElement | null)[]>([]);
  // Valores sorteados por letra: no pueden ser clases estáticas, se escriben directo.
  useLayoutEffect(() => {
    letters.forEach((l, i) => {
      const el = refs.current[i];
      if (!el) return;
      el.style.left = `${l.left}%`;
      el.style.top = `${l.top}%`;
      el.style.fontSize = `${l.fontSize}px`;
      el.style.setProperty("--r0", `${l.rotateFrom}deg`);
      el.style.setProperty("--r1", `${l.rotateTo}deg`);
      el.style.animationDuration = `${l.durationSeconds}s`;
      el.style.animationDelay = `${l.delaySeconds}s`;
    });
  }, [letters]);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[radial-gradient(ellipse_70%_50%_at_50%_35%,rgba(127,119,221,0.22),transparent_70%)]"
    >
      {letters.map((l, i) => (
        <span
          key={i}
          className="absolute font-unbounded font-extrabold text-play-accent opacity-[0.07] [text-shadow:0_0_18px_rgba(175,169,236,0.8)] animate-tf-drift motion-reduce:animate-none"
          ref={el => {
            refs.current[i] = el;
          }}
        >
          {l.letter}
        </span>
      ))}
    </div>
  );
}
