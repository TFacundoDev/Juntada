import { Btn } from "../ui/Btn";
import { AlertIcon } from "../ui/icons";
import { DialogFrame } from "./DialogFrame";
import { NoticeBody, noticeGlow } from "./NoticeBody";

interface AlertDialogProps {
  title: string;
  message: string;
  confirmLabel?: string;
  onClose: () => void;
}

const TITLE_ID = "jt-alert-title-label";

/**
 * Aviso de un solo botón ("Entendido") — a diferencia de ConfirmDialog, no
 * hay nada que confirmar/cancelar, solo algo que ya pasó y que el jugador
 * necesita ver (ej. "Fuiste expulsado del grupo") en vez de perderse en un
 * banner que puede quedar tapado por la pantalla a la que se lo redirige
 * justo después. Reusa el mismo look rojo/alerta de ConfirmDialog (NoticeBody).
 */
export function AlertDialog({ title, message, confirmLabel = "Entendido", onClose }: AlertDialogProps) {
  return (
    <DialogFrame
      onClose={onClose}
      role="alertdialog"
      titleId={TITLE_ID}
      textAlign="center"
      cardClassName={`jt-card-glow ${noticeGlow.danger}`}
    >
      <NoticeBody tone="danger" icon={<AlertIcon size={22} color="#F09595" />} title={title} titleId={TITLE_ID} message={message}>
        <Btn variant="danger" onClick={onClose} className="w-full px-5 py-[11px] text-[13px]">
          {confirmLabel}
        </Btn>
      </NoticeBody>
    </DialogFrame>
  );
}
