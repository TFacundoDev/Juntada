import { Btn } from "../ui/Btn";
import { DialogFrame } from "./DialogFrame";
import { QRCode } from "../ui/QRCode";
import { useCopyToClipboard } from "../../hooks/ui/useCopyToClipboard";

interface QRDialogProps {
  title: string;
  subtitle?: string;
  value: string;
  onClose: () => void;
  /**
   * `false` para un QR de solo lectura (sin botón de compartir/copiar) —
   * la sala ahora separa "ver QR" de "compartir enlace" (ShareLinkDialog)
   * en vez de mezclar las dos acciones en un mismo diálogo.
   */
  showShare?: boolean;
}

// Los tipos de lib.dom de TS declaran navigator.share como siempre definido,
// lo que impide el narrowing por feature-detection — se chequea con un cast
// explícito en su lugar.
const canShare = typeof (navigator as { share?: unknown }).share === "function";

const TITLE_ID = "jt-qr-title-label";

/** Muestra un código de sala/grupo como QR, opcionalmente con un botón de compartir/copiar link. */
export function QRDialog({ title, subtitle, value, onClose, showShare = true }: QRDialogProps) {
  const { copied, copy: copyLink } = useCopyToClipboard(2000);

  // Los navegadores mobile reciben la hoja nativa de compartir (WhatsApp,
  // SMS, etc.) cuando está disponible; en todo el resto cae a copiar el
  // link al portapapeles, con una confirmación breve de "Copiado" ya que no
  // hay feedback a nivel de sistema operativo para eso.
  const shareLink = async () => {
    if (canShare) {
      try {
        await navigator.share({ title, url: value });
      } catch {
        /* el usuario canceló la hoja de compartir — no hay nada que hacer */
      }
      return;
    }
    copyLink(value);
  };

  return (
    <DialogFrame onClose={onClose} titleId={TITLE_ID} maxWidth={340} textAlign="center">
      <p id={TITLE_ID} className="mb-1.5 text-[17px] font-extrabold">
        {title}
      </p>
      {subtitle && <p className="mb-[18px] text-[13px] leading-[1.4] text-jt-muted">{subtitle}</p>}
      <div className="mb-[18px] flex justify-center rounded-[14px] bg-[#f2f0fb] p-3">
        <QRCode value={value} />
      </div>
      {showShare && (
        <Btn variant="ghost" onClick={shareLink} className="mb-2.5">
          {copied ? "Copiado" : canShare ? "Compartir enlace" : "Copiar enlace"}
        </Btn>
      )}
      <Btn variant="ghost" onClick={onClose}>
        Cerrar
      </Btn>
    </DialogFrame>
  );
}
