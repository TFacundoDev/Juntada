import { AlertIcon } from "./icons";
import clsx from "clsx";
import { DEFAULT_COLORS } from "../../theme/styles/colors";

/**
 * Un banner de error que se auto-limpia. El estado de error de quien lo usa
 * (ver `useMultiplayerSocket`) ya se auto-cronometra después de unos
 * segundos; el trabajo de este componente es solo hacer visible un fallo
 * *repetido* aunque el texto del mensaje sea idéntico al que ya está en
 * pantalla — `flashKey` se incrementa en cada (re-)disparo, y usarlo como
 * `key` del elemento fuerza un remount para que la animación de destello se
 * repita en vez de no hacer nada en silencio.
 */
export function ErrorBanner({ message, flashKey, variant = "block" }: { message: string; flashKey: number; variant?: "block" | "inline" }) {
  if (!message) return null;

  return (
    <div
      key={flashKey}
      className={clsx(
        "flex animate-jt-error-flash items-center gap-2 motion-reduce:animate-none",
        variant === "block" ? "mb-4 rounded-[10px] border-l-[3px] border-jt-danger-text bg-jt-danger-bg px-3.5 py-2.5" : "mt-2.5",
      )}
    >
      <span className="flex shrink-0" aria-hidden>
        <AlertIcon size={variant === "block" ? 16 : 14} color={`var(--jt-danger-text, ${DEFAULT_COLORS.dangerText})`} />
      </span>
      <span className="flex-1 text-left text-[13px] leading-[1.4] text-jt-danger-text">{message}</span>
    </div>
  );
}
