import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import clsx from "clsx";

const EXIT_MS = 200;

/**
 * Un banner breve que se auto-cierra (ej. "X se desconectó") — el padre es
 * dueño del estado del mensaje, pero este componente retiene el último
 * mensaje un instante más para poder reproducir su propia salida (en vez de
 * desaparecer de golpe en el mismo tick en que el padre limpia el estado) y
 * recién ahí llama a `onExpire`. No renderiza nada cuando no hay nada que
 * mostrar, así quien lo usa puede montarlo incondicionalmente.
 *
 * Portal a document.body: se monta desde LobbyScreen/RoundScreen, ambos
 * colgando del <ScreenFade> de App.tsx, que anima con `transform` durante
 * 0.32s al entrar a la pantalla — un toast que aparece justo en ese instante
 * (ej. un error de join) quedaría atrapado por ese `transform` y mal ubicado
 * en vez de fijo al viewport. Mismo motivo que RoomEntryModal/GroupEntryModal.
 */
export function Toast({ message, duration = 3000, onExpire }: { message: string | null; duration?: number; onExpire: () => void }) {
  const [shown, setShown] = useState(message);
  const [phase, setPhase] = useState<"in" | "out">("in");

  useEffect(() => {
    if (!message) return;
    setShown(message);
    setPhase("in");
    const t = setTimeout(() => setPhase("out"), duration);
    return () => clearTimeout(t);
  }, [message, duration]);

  useEffect(() => {
    if (phase !== "out" || !shown) return;
    const t = setTimeout(onExpire, EXIT_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, shown]);

  if (!shown) return null;

  return createPortal(
    <div
      className={clsx(
        "fixed top-4 left-1/2 z-[var(--jt-z-toast,2000)] flex max-w-[calc(100vw-32px)] items-center gap-2 rounded-full border border-jt-accent-border bg-jt-surface px-[18px] py-2.5 text-center text-[13px] font-semibold text-[#e8e4f0] shadow-jt-toast motion-reduce:animate-none",
        phase === "out" ? "animate-jt-toast-out" : "animate-jt-toast-in",
      )}
    >
      <span aria-hidden className="size-[7px] shrink-0 rounded-full bg-jt-accent-strong shadow-jt-toast-dot" />
      {shown}
    </div>,
    document.body,
  );
}
