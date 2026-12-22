import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useTutifrutiSfxContext } from "./tutifrutiSfxContext";
import { swipeStep } from "../utils/review";

/**
 * Paginado de la revisión en celular: una categoría por vez con ‹ › y
 * deslizando el dedo (sin arrancar sobre un botón). La tarjeta nueva entra
 * de costado en 260ms, suena `page` y se vuelve arriba. `paged` = false
 * (desde 700px de ancho) muestra todas y apaga todo esto.
 */
export function useReviewPager(count: number, paged: boolean) {
  const sfx = useTutifrutiSfxContext();
  const reduced = usePrefersReducedMotion();
  const [page, setPage] = useState(0);
  const cardRefs = useRef<(HTMLElement | null)[]>([]);
  const startX = useRef<number | null>(null);
  const lastStep = useRef(0);

  // Si cambian las categorías (otra ronda), no quedar en una página que no existe.
  const current = Math.min(page, Math.max(0, count - 1));

  const go = useCallback(
    (step: number) => {
      const next = current + step;
      if (next < 0 || next >= count) return;
      lastStep.current = step;
      setPage(next);
      sfx.play("page");
      window.scrollTo?.({ top: 0 });
    },
    [current, count, sfx],
  );

  // La tarjeta que entra viene del lado hacia el que se avanzó.
  useEffect(() => {
    if (!paged || lastStep.current === 0) return;
    cardRefs.current[current]?.animate?.(
      [
        { opacity: 0, transform: `translateX(${lastStep.current * 40}px)` },
        { opacity: 1, transform: "none" },
      ],
      { duration: reduced ? 1 : 260, easing: "cubic-bezier(.2,.8,.3,1)" },
    );
  }, [current, paged, reduced]);

  const onPointerDown = (e: PointerEvent) => {
    startX.current = paged && !(e.target as HTMLElement).closest("button") ? e.clientX : null;
  };
  const onPointerUp = (e: PointerEvent) => {
    if (startX.current === null) return;
    const step = swipeStep(e.clientX - startX.current);
    startX.current = null;
    if (step) go(step);
  };

  return { page: current, go, cardRefs, swipeHandlers: { onPointerDown, onPointerUp } };
}
