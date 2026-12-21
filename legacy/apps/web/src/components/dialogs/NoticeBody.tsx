import clsx from "clsx";
import type { ReactNode } from "react";

/**
 * Cuerpo compartido de ConfirmDialog y AlertDialog: ícono con anillo
 * pulsante, título, mensaje y la fila de acciones. El tono decide el color
 * del badge ("danger" rojo para salir del todo o avisar algo grave, "warn"
 * ámbar para retroceder un paso dentro del mismo flujo). El glow de la card
 * se pasa aparte con `noticeGlow`, porque lo pinta la card de DialogFrame.
 */
export type NoticeTone = "danger" | "warn";

export const noticeGlow: Record<NoticeTone, string> = {
  danger: "[--jt-glow-color:rgba(226,75,74,0.22)]",
  warn: "[--jt-glow-color:var(--jt-warn-glow,rgba(226,196,74,0.22))]",
};

const BADGE: Record<NoticeTone, string> = {
  danger: "border-jt-danger-edge bg-jt-danger-tint",
  warn: "border-jt-warn-edge bg-jt-warn-tint",
};

const PING: Record<NoticeTone, string> = {
  danger: "bg-jt-danger-pulse",
  warn: "bg-jt-warn-pulse",
};

interface NoticeBodyProps {
  tone: NoticeTone;
  icon: ReactNode;
  title: string;
  titleId: string;
  message: string;
  children: ReactNode;
}

export function NoticeBody({ tone, icon, title, titleId, message, children }: NoticeBodyProps) {
  return (
    <>
      <div className="relative mx-auto mb-4 size-12">
        {/* Reusa jt-animate-ping (homeDesign.css), que ya se apaga con reduced-motion. */}
        <div className={clsx("jt-animate-ping absolute inset-0 rounded-[14px] motion-reduce:opacity-0", PING[tone])} />
        <div className={clsx("relative flex size-full items-center justify-center rounded-[14px] border", BADGE[tone])}>{icon}</div>
      </div>
      <p id={titleId} className="relative m-0 mb-1.5 text-base font-extrabold text-white">
        {title}
      </p>
      <p className="relative m-0 mb-5 text-[13px] leading-normal text-jt-muted-text">{message}</p>
      <div className="relative flex gap-2.5">{children}</div>
    </>
  );
}
