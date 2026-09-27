import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// confetti() de la referencia: 70 papelitos, estos colores, caen girando.
const COLORS = ["bg-play-mint", "bg-play-accent-strong", "bg-play-warn", "bg-tf-coral", "bg-tf-orange", "bg-white"];
const PIECES = 70;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

/** Lluvia de confeti a pantalla completa; se desmonta sola al terminar de caer. */
export function Confetti({ onDone }: { onDone?: () => void }) {
  const refs = useRef<(HTMLDivElement | null)[]>([]);
  const [alive, setAlive] = useState(true);

  useLayoutEffect(() => {
    const falls = refs.current.map(el => {
      if (!el) return undefined;
      // Posición al azar por papelito: se escribe directo (no puede ser una clase).
      el.style.left = `${rand(0, 100)}vw`;
      return el.animate?.(
        [{ transform: "translateY(0) rotate(0)" }, { transform: `translate(${rand(-80, 80)}px, 110vh) rotate(${rand(360, 1080)}deg)` }],
        { duration: rand(1800, 3200), delay: rand(0, 400), easing: "cubic-bezier(.3,.6,.5,1)", fill: "forwards" },
      );
    });
    void Promise.all(falls.map(f => f?.finished)).then(
      () => {
        setAlive(false);
        onDone?.();
      },
      () => {},
    );
    // Una lluvia por montaje.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!alive) return null;
  return createPortal(
    <div aria-hidden="true">
      {Array.from({ length: PIECES }, (_, i) => (
        <div
          key={i}
          ref={el => {
            refs.current[i] = el;
          }}
          className={`pointer-events-none fixed -top-5 z-40 h-3.5 w-[9px] rounded-[2px] ${COLORS[i % COLORS.length]}`}
        />
      ))}
    </div>,
    document.body,
  );
}
