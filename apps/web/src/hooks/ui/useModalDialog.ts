import { useEffect, useRef, useState } from "react";

// `<video>`/`<canvas>` quedan deliberadamente afuera: ninguno es focusable
// sin `controls`/`tabindex`, y el video de QRScannerDialog no tiene ninguno
// de los dos — así el foco inicial cae solo en controles reales (ej. el
// botón "Cancelar"), sin necesidad de un caso especial por consumidor.
const FOCUSABLE =
  "a[href],button:not([disabled]),input:not([disabled]),select:not([disabled])," +
  'textarea:not([disabled]),[tabindex]:not([tabindex="-1"])';

// Diálogos abiertos: solo el de arriba de todo toma el foco y atiende
// Escape/Tab. Sin esto, un diálogo abierto encima de otro (ej. el escáner de
// QR sobre el modal de entrar a un grupo) cerraría los dos con un Escape, y
// las dos capturas de foco se pelearían por el Tab. "Arriba" = el que se
// renderizó por primera vez más tarde: el orden de render (padre antes que
// hijo) sirve también cuando los dos se montan juntos, a diferencia del de
// los efectos (hijo antes que padre).
const openDialogs = new Set<number>();
let renderSeq = 0;

function isTopDialog(order: number): boolean {
  return order === Math.max(...openDialogs);
}

function visibleFocusables(card: HTMLElement): HTMLElement[] {
  return Array.from(card.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(el => el.offsetParent !== null);
}

/**
 * Comportamiento de teclado/foco de un diálogo modal: foco inicial adentro
 * (el primer control, o la card si no hay ninguno), Tab/Shift+Tab atrapados
 * en la card, Escape cierra y, al desmontarse, el foco vuelve a donde estaba.
 * Devuelve la ref que va en la card (el nodo con `role="dialog"`, que además
 * necesita `tabIndex={-1}` para poder recibir el foco).
 */
export function useModalDialog<T extends HTMLElement = HTMLDivElement>(onClose: () => void, closeOnEscape = true) {
  const cardRef = useRef<T>(null);
  // Se lee en el primer render, antes de que un `autoFocus` de adentro del
  // diálogo mueva el foco: es el elemento al que hay que devolverlo.
  const [focusAtRender] = useState(() => document.activeElement as HTMLElement | null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const [order] = useState(() => ++renderSeq);

  // Captura de foco + foco inicial: deps `[]` a propósito — separado del
  // efecto de teclado de abajo para que un `onClose` inline (arrow function
  // nueva en cada render del padre) no vuelva a robar el foco en cada
  // re-render.
  useEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    openDialogs.add(order);
    // Si el elemento enfocado al renderizar ya no existe (ej. el botón de un
    // diálogo que se cerró en el mismo commit que abrió este), se devuelve el
    // foco a donde lo dejó ese diálogo al cerrarse: su cleanup ya corrió.
    restoreFocusRef.current =
      focusAtRender && document.contains(focusAtRender) ? focusAtRender : (document.activeElement as HTMLElement | null);
    if (isTopDialog(order) && !card.contains(document.activeElement)) (visibleFocusables(card)[0] ?? card).focus();
    return () => {
      openDialogs.delete(order);
      const target = restoreFocusRef.current;
      if (target && document.contains(target)) target.focus();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar/desmontar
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
      if (!card || !isTopDialog(order)) return;
      if (e.key === "Escape") {
        if (closeOnEscapeRef.current) {
          // Immediate: ningún otro diálogo (ni listener de document) debe ver
          // este mismo Escape después de que el de arriba lo atendió.
          e.stopImmediatePropagation();
          onCloseRef.current();
        }
        return;
      }
      if (e.key !== "Tab") return;
      const list = visibleFocusables(card);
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
    // eslint-disable-next-line react-hooks/exhaustive-deps -- solo al montar/desmontar
  }, []);

  return cardRef;
}
