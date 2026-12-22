import { Btn } from "../ui/Btn";
import { BackArrowIcon, AlertIcon } from "../ui/icons";
import { DialogFrame } from "./DialogFrame";
import { NoticeBody, noticeGlow } from "./NoticeBody";

interface ConfirmDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  onCancel: () => void;
  /**
   * "exit" (por defecto, rojo + ícono de alerta): dejar el flujo actual del
   * todo (salir al menú principal, salir de un grupo) — irreversible sin
   * repetir un código. "back" (ámbar + ícono de flecha): retroceder un paso
   * dentro del mismo flujo (volver atrás en la partida, volver a jugadores,
   * volver al grupo) — se puede volver a entrar sin fricción. Antes ambos
   * casos compartían el mismo rojo/ícono de alerta, así que "¿Volver
   * atrás?" y "¿Volver al menú principal?" se veían idénticos pese a ser
   * severidades bien distintas.
   */
  tone?: "exit" | "back";
}

const TITLE_ID = "jt-confirm-title-label";

/**
 * Diálogo genérico de "¿estás seguro?" con confirmar/cancelar — usado en
 * toda la app (salir de una partida, del grupo, etc.). Centrado, con un
 * ícono arriba y texto más chico que antes: el título/mensaje grandes y
 * alineados a la izquierda leían más como un encabezado de pantalla que
 * como un aviso puntual. Ver `tone` arriba para la diferencia visual entre
 * "salir del todo" y "retroceder un paso".
 */
export function ConfirmDialog({
  title,
  message,
  confirmLabel = "Confirmar",
  cancelLabel = "Cancelar",
  onConfirm,
  onCancel,
  tone = "exit",
}: ConfirmDialogProps) {
  const noticeTone = tone === "back" ? "warn" : "danger";
  return (
    <DialogFrame
      onClose={onCancel}
      role="alertdialog"
      titleId={TITLE_ID}
      textAlign="center"
      cardClassName={`jt-card-glow ${noticeGlow[noticeTone]}`}
    >
      <NoticeBody
        tone={noticeTone}
        icon={tone === "back" ? <BackArrowIcon size={22} color="#E8C868" /> : <AlertIcon size={22} color="#F09595" />}
        title={title}
        titleId={TITLE_ID}
        message={message}
      >
        <Btn variant="ghost" onClick={onCancel} className="px-5 py-[11px] text-[13px]">
          {cancelLabel}
        </Btn>
        <Btn variant="danger" onClick={onConfirm} className="px-5 py-[11px] text-[13px]">
          {confirmLabel}
        </Btn>
      </NoticeBody>
    </DialogFrame>
  );
}
