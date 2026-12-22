import type { ReactNode } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";

/**
 * Padding/margen inferior que necesita el contenido de una pantalla que usa
 * <StickyActionBar> para que esta no le tape la última card — fuente única
 * de verdad en vez de repetir el número 88 suelto en cada pantalla.
 */
export const STICKY_ACTION_BAR_CLEARANCE = 88;

// Degradé que funde la barra con el fondo real del juego (--jt-bg, que cada
// juego con tema propio pisa) en vez de uno fijo.
const FADE = "bg-[linear-gradient(transparent,var(--jt-bg,#0f0c1d)_24%)]";

/**
 * Una única acción principal fijada abajo de la pantalla con un degradé para
 * que nunca se pierda debajo de un contenido largo con scroll.
 *
 * - `placement="viewport"` (por defecto): fija al viewport, como en el lobby
 *   online (`MultiplayerGame.tsx`) y el setup local pasa-y-juega. El
 *   contenido necesita su propio padding inferior
 *   (STICKY_ACTION_BAR_CLEARANCE). Va por portal a document.body: esto
 *   cuelga del <ScreenFade> de App.tsx, que anima con `transform` al montar
 *   la pantalla, y un `transform` en un ancestro atrapa cualquier `position:
 *   fixed` de adentro (mismo motivo que RoomEntryModal/GroupEntryModal).
 * - `placement="flow"`: `sticky` como último elemento del flujo con scroll,
 *   empujada abajo con `margin-top: auto`. Queda pegada abajo de lo visible
 *   mientras se scrollea y, al llegar al final, se ubica debajo del último
 *   contenido sin taparlo (nunca `absolute` dentro de un contenedor con
 *   scroll: la barra quedaba en el medio de la lista). Fondo, padding y
 *   cortes responsive los pone cada juego por `className`.
 */
export function StickyActionBar({
  children,
  placement = "viewport",
  className,
}: {
  children: ReactNode;
  placement?: "viewport" | "flow";
  className?: string;
}) {
  if (placement === "flow") {
    return <div className={clsx("sticky bottom-0 z-[5] mt-auto", className)}>{children}</div>;
  }
  return createPortal(
    <div
      className={clsx(
        "fixed inset-x-0 bottom-0 z-[var(--jt-z-sticky-bar,10)] px-4 pt-3 pb-[calc(12px+env(safe-area-inset-bottom))]",
        FADE,
        className,
      )}
    >
      <div className="mx-auto max-w-[480px]">{children}</div>
    </div>,
    document.body,
  );
}
