import type { ReactNode } from "react";
import clsx from "clsx";
import { PrimaryButton } from "../../../../components/game-kit/PrimaryButton";

interface ResultActionsProps {
  /** null = no puedo avanzar (invitado online): se muestra `waiting`. */
  next: { label: string; onClick: () => void } | null;
  waiting?: string;
  shown: boolean;
  animate: boolean;
  /** Extras debajo (ej. volver al lobby). */
  children?: ReactNode;
}

/** Botón para seguir (solo quien puede), la espera del resto y lo que venga abajo. */
export function ResultActions({ next, waiting, shown, animate, children }: ResultActionsProps) {
  return (
    <div className={clsx(!shown && "invisible", shown && animate && "animate-cc-fade-fast motion-reduce:animate-none")}>
      {next ? (
        <PrimaryButton onClick={next.onClick}>{next.label}</PrimaryButton>
      ) : (
        waiting && <p className="m-0 text-center text-sm text-cc-muted">{waiting}</p>
      )}
      {children}
    </div>
  );
}
