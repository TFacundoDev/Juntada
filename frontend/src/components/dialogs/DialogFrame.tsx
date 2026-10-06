import type { CSSProperties, ReactNode } from "react";
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";

// `<video>`/`<canvas>` quedan deliberadamente afuera: ninguno es focusable
// sin `controls`/`tabindex`, y el video de QRScannerDialog no tiene ninguno
// de los dos — así el foco inicial cae solo en controles reales (ej. el
// botón "Cancelar"), sin necesidad de un caso especial por consumidor.
const FOCUSABLE =
  "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled])," +
  'textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

interface DialogFrameProps {
  onClose: () => void;
  /** `alertdialog` solo para diálogos que exigen una decisión (ConfirmDialog). */
  role?: "dialog" | "alertdialog";
  /** id del nodo de título dentro de `children`; conecta `aria-labelledby`. */
  titleId?: string;
  /** Escape cierra el diálogo. Independiente de `closeOnOverlayClick`. */
  closeOnEscape?: boolean;
  maxWidth?: number;
  padding?: CSSProperties["padding"];
  overlayOpacity?: number;
  /**
   * Desenfoca lo que queda detrás del overlay (ej. NewGameDialog en mobile,
   * donde el menú del grupo debe seguir viéndose de fondo pero borroso) en
   * vez del oscurecido liso por defecto.
   */
  overlayBlur?: number;
  textAlign?: CSSProperties["textAlign"];
  /**
   * Overrides puntuales para la card interna — ej. el `overflow: hidden` +
   * `position: relative` de `GameDetailDialog` para su propio botón de
   * cerrar.
   */
  cardStyle?: CSSProperties;
  /**
   * `false` para un aviso único (`WelcomeDialog`) que debe cerrarse
   * explícitamente con su propio botón — tocar el fondo no debería
   * saltearlo en silencio.
   */
  closeOnOverlayClick?: boolean;
  /**
   * Clase extra para la card — permite que un diálogo puntual (ej.
   * `GameDetailDialog`) crezca en pantallas grandes vía @media en su propio
   * CSS, algo que `maxWidth` (un número fijo, sin puntos de quiebre) no
   * puede hacer solo.
   */
  cardClassName?: string;
  children: ReactNode;
}

/**
 * Marco compartido de overlay fijo + card centrada detrás de todo diálogo
 * modal (`ConfirmDialog`, `GameDetailDialog`, `QRScannerDialog`, `QRDialog`,
 * ...) — tocar el overlay en sí cierra el diálogo; tocar la card no (por el
 * `stopPropagation`), así un toque adentro nunca burbujea como un cierre
 * accidental.
 *
 * Portal a document.body: estos diálogos suelen vivir dentro del
 * `<ScreenFade>` de una pantalla (theme/screenTransitions.css), que anima
 * con `transform` — un ancestro con `transform` pasa a ser el "containing
 * block" de cualquier descendiente `position: fixed`, así que sin portal el
 * overlay quedaba atado a la posición de ese contenedor (a veces fuera de la
 * ventana visible) en vez de cubrir y centrarse en toda la ventana de
 * verdad. Mismo criterio que GroupEntryModal.tsx.
 */
export function DialogFrame({
  onClose,
  role = "dialog",
  titleId,
  closeOnEscape = true,
  maxWidth = 360,
  padding = "24px 20px",
  overlayOpacity = 0.75,
  overlayBlur,
  textAlign,
  cardStyle,
  cardClassName,
  closeOnOverlayClick = true,
  children,
}: DialogFrameProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  // Captura de foco + foco inicial: deps `[]` a propósito — separado del
  // efecto de teclado de abajo para que un `onClose` inline (arrow function
  // nueva en cada render del padre) no vuelva a robar el foco en cada
  // re-render.
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const prev = document.activeElement as HTMLElement | null;
    const focusables = Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null);
    (focusables[0] ?? card).focus();
    return () => {
      if (prev && document.contains(prev)) prev.focus();
    };
  }, []);

  // Listener de teclado en `document`: deps `[]`, lee `onClose`/`closeOnEscape`
  // vía refs para no reinstalarse (y por lo tanto no re-ejecutar la captura de
  // foco de arriba) en cada render del padre.
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const closeOnEscapeRef = useRef(closeOnEscape);
  closeOnEscapeRef.current = closeOnEscape;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const card = cardRef.current;
      if (!card) return;
      if (e.key === "Escape") {
        if (closeOnEscapeRef.current) {
          e.stopPropagation();
          onCloseRef.current();
        }
        return;
      }
      if (e.key !== "Tab") return;
      const list = Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null);
      if (list.length === 0) {
        e.preventDefault();
        card.focus();
        return;
      }
      const first = list[0];
      const last = list[list.length - 1];
      const active = document.activeElement;
      if (e.shiftKey && (active === first || active === card)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && active === last) {
        e.preventDefault();
        first.focus();
      } else if (!card.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return createPortal(
    <div
      className="jt-dialog-overlay fixed inset-0 z-[var(--jt-z-dialog,1000)] flex animate-jt-dialog-overlay-in items-center justify-center p-5"
      onClick={closeOnOverlayClick ? onClose : undefined}
      // Opacidad y desenfoque llegan por props: no son clases estáticas.
      style={{
        background: `rgba(15,12,29,${overlayOpacity})`,
        backdropFilter: overlayBlur ? `blur(${overlayBlur}px)` : undefined,
        WebkitBackdropFilter: overlayBlur ? `blur(${overlayBlur}px)` : undefined,
      }}
    >
      <div
        ref={cardRef}
        role={role}
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        // Los botones de acción responden al hover/press en vez de quedarse
        // estáticos hasta el click (Btn ya trae su propia transition). El :not()
        // repetido de "press" le da más especificidad que el hover: Tailwind
        // las emite en orden alfabético y, igualadas, el hover taparía al press.
        className={clsx(
          "jt-dialog-card w-full animate-jt-dialog-card-in rounded-2xl border border-jt-accent-border bg-jt-surface shadow-[0_20px_60px_rgba(0,0,0,0.5)]",
          "[&_button:not(:disabled):hover]:scale-[1.03] [&_button:not(:disabled):not(:disabled):active]:scale-[0.96]",
          cardClassName,
        )}
        onClick={e => e.stopPropagation()}
        style={{ padding, maxWidth, textAlign, ...cardStyle }}
      >
        {children}
      </div>
    </div>,
    document.body,
  );
}
