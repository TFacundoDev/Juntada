import { memo, type CSSProperties, type ReactNode } from "react";
import { washPaint } from "../utils/wash";

interface ColorWashProps {
  /** Hex que tiñe el área del juego; null = fondo oscuro de base. */
  color: string | null;
  /** Versión oscurecida del color (mientras se muestra el objetivo). */
  dim?: boolean;
  children: ReactNode;
}

/**
 * El color vive en el fondo: tiñe toda la pantalla, detrás del navbar de la
 * app (que tiene su propio fondo), como #wash de la referencia (transición de
 * 0,5 s), con la textura de grano encima, y deja en --cc-fg / --cc-fg-soft
 * la tinta que se lee sobre ese color (text-cc-fg / text-cc-fg-soft), para
 * que el texto nunca quede ilegible. Lo reciben mostrar, adivinar y resultado.
 */
export const ColorWash = memo(function ColorWash({ color, dim = false, children }: ColorWashProps) {
  const paint = washPaint(color, dim);
  // Los tres valores cambian en vivo (el color que vas armando), así que
  // viajan como variables CSS; las clases de abajo son estáticas.
  const vars = { "--cc-wash": paint.background, "--cc-fg": paint.fg, "--cc-fg-soft": paint.fgSoft } as CSSProperties;

  return (
    <div
      data-testid="color-wash"
      className="relative isolate text-cc-fg transition-colors duration-400 motion-reduce:transition-none"
      style={vars}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-(--cc-wash) transition-[background-color] duration-500 ease-[ease] motion-reduce:transition-none"
      />
      <div aria-hidden="true" className="cc-grain pointer-events-none fixed inset-0 -z-10 opacity-[.18] mix-blend-overlay" />
      {children}
    </div>
  );
});
