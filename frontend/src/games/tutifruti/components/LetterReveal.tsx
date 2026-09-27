import { useEffect, useState } from "react";
import clsx from "clsx";
import { T } from "../../../theme/styles/classes";

/**
 * Card chica con la letra de la ronda, de recordatorio en Escritura y
 * Revisión (el sorteo grande es LetterDraw). La letra hace un pop cuando
 * cambia. Se reemplaza por la letra de la cabecera nueva en las fases 3 y 4.
 */
export function LetterReveal({ letter, label = "La letra es..." }: { letter: string; label?: string }) {
  const [animate, setAnimate] = useState(false);
  useEffect(() => {
    const showId = setTimeout(() => setAnimate(true), 0);
    const hideId = setTimeout(() => setAnimate(false), 550);
    return () => {
      clearTimeout(showId);
      clearTimeout(hideId);
    };
  }, [letter]);

  return (
    <div
      className={clsx(
        T.cardHighlight,
        "relative overflow-hidden p-[18px_20px] text-center",
        // Brillo radial del acento que asoma desde arriba de la card.
        "before:pointer-events-none before:absolute before:inset-[-60%_-20%_auto_-20%] before:h-40 before:bg-[radial-gradient(60%_100%_at_50%_0%,color-mix(in_srgb,var(--color-jt-accent-strong)_30%,transparent),transparent_75%)] before:content-['']",
      )}
    >
      <p className="mb-1 text-xs text-jt-muted-text">{label}</p>
      <p
        key={letter}
        className={clsx(
          "m-0 text-[32px] leading-none font-extrabold text-jt-accent-strong",
          animate && "animate-tf-letter-pop motion-reduce:animate-none",
        )}
      >
        {letter}
      </p>
    </div>
  );
}
