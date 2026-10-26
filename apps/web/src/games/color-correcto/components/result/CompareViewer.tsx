import { useRef, type CSSProperties } from "react";
import clsx from "clsx";
import { inkOn } from "@juntada/color-correcto-scoring";
import { swipeDirection } from "../../utils/result";

interface CompareViewerProps {
  target: string;
  /** Color de la mitad derecha (el mío o el del jugador elegido). */
  guess: string;
  /** "Vos" o el nombre del jugador elegido. */
  label: string;
  /** "Estás viendo el color de X" (null cuando miro el mío). */
  watching: string | null;
  seamShown: boolean;
  guessShown: boolean;
  /** Animar la costura y el primer barrido (false al reconectar). */
  animate: boolean;
  /** Cambia con cada jugador elegido: repite el barrido corto. */
  swapKey: string;
  swapped: boolean;
  onSwipe?: (dir: 1 | -1) => void;
}

/** Comparación grande: a la izquierda el color real, a la derecha el elegido. */
export function CompareViewer({
  target,
  guess,
  label,
  watching,
  seamShown,
  guessShown,
  animate,
  swapKey,
  swapped,
  onSwipe,
}: CompareViewerProps) {
  const startX = useRef<number | null>(null);
  const vars = { "--real": target, "--real-ink": inkOn(target), "--guess": guess, "--guess-ink": inkOn(guess) } as CSSProperties;

  return (
    <div
      aria-live="polite"
      style={vars}
      onPointerDown={e => {
        startX.current = e.clientX;
      }}
      onPointerUp={e => {
        if (startX.current === null) return;
        const dir = swipeDirection(e.clientX - startX.current);
        startX.current = null;
        if (dir !== 0) onSwipe?.(dir);
      }}
      className={clsx(
        "relative mt-1.5 mb-3.5 flex h-[130px] touch-pan-y overflow-hidden rounded-[22px] shadow-[0_20px_50px_-20px_rgba(0,0,0,.6)] @min-cc-compu:h-[220px]",
        onSwipe && "cursor-grab",
      )}
    >
      <div className="flex flex-1 items-end bg-(--real) px-3 py-2.5 text-[13px] font-extrabold text-(--real-ink)">Real</div>
      <div
        key={swapKey}
        className={clsx(
          "flex flex-1 items-end bg-(--guess) px-3 py-2.5 text-[13px] font-extrabold text-(--guess-ink)",
          !guessShown && "[clip-path:inset(0_0_0_100%)]",
          guessShown && animate && !swapped && "animate-cc-sweep motion-reduce:animate-none",
          guessShown && swapped && "animate-cc-sweep-fast motion-reduce:animate-none",
        )}
      >
        {label}
      </div>
      <i
        aria-hidden="true"
        className={clsx(
          "absolute inset-y-0 left-1/2 -ml-[1.5px] w-[3px] bg-white/85",
          !seamShown ? "scale-y-0" : animate ? "animate-cc-seam motion-reduce:animate-none" : "scale-y-100",
        )}
      />
      <span
        className={clsx(
          "absolute top-2.5 right-3 rounded-full bg-black/28 px-2.5 py-[3px] text-xs font-extrabold text-white transition-opacity duration-250",
          watching ? "opacity-100" : "opacity-0",
        )}
      >
        {watching}
      </span>
    </div>
  );
}
