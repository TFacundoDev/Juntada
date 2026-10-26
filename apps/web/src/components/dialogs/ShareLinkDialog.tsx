import { Btn } from "../ui/Btn";
import { DialogFrame } from "./DialogFrame";
import { useCopyToClipboard } from "../../hooks/ui/useCopyToClipboard";

interface ShareLinkDialogProps {
  title: string;
  subtitle?: string;
  value: string;
  onClose: () => void;
}

// Ver comentario en QRDialog — mismo motivo de cast explícito.
const canShare = typeof (navigator as { share?: unknown }).share === "function";

const TITLE_ID = "jt-sharelink-title-label";

/**
 * Bloque centrado (mismo marco que QRDialog) para compartir el enlace de
 * invitación como texto, en vez de como QR: muestra el link entero y
 * tocarlo lo copia, más el botón de compartir nativo cuando el navegador lo
 * soporta — misma acción de "compartir" que ya existía, separada acá del QR.
 */
export function ShareLinkDialog({ title, subtitle, value, onClose }: ShareLinkDialogProps) {
  const { copied, copy: copyLink } = useCopyToClipboard();

  const share = async () => {
    try {
      await navigator.share({ title, url: value });
    } catch {
      /* el usuario canceló la hoja de compartir — no hay nada que hacer */
    }
  };

  return (
    <DialogFrame onClose={onClose} titleId={TITLE_ID} maxWidth={360} textAlign="center">
      <p id={TITLE_ID} className="mb-1.5 text-[17px] font-extrabold">
        {title}
      </p>
      {subtitle && <p className="mb-[18px] text-[13px] leading-[1.4] text-jt-muted">{subtitle}</p>}
      <button
        type="button"
        onClick={() => copyLink(value)}
        className="mb-2 block w-full cursor-pointer rounded-xl border-[1.5px] border-dashed border-jt-accent-border-soft bg-jt-accent-soft px-4 py-3.5 text-[13px] font-bold break-all text-jt-accent-strong"
      >
        {value}
      </button>
      <p className="mb-[18px] text-[12px] text-jt-muted">{copied ? "Copiado" : "Tocá para copiar"}</p>
      {canShare && (
        <Btn variant="primary" onClick={share} className="mb-2.5">
          Compartir
        </Btn>
      )}
      <Btn variant="ghost" onClick={onClose}>
        Cerrar
      </Btn>
    </DialogFrame>
  );
}
