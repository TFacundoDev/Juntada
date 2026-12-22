import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Btn } from "../ui/Btn";
import { DialogFrame } from "./DialogFrame";
import { ErrorBanner } from "../ui/ErrorBanner";

interface QRScannerDialogProps {
  title: string;
  onScan: (raw: string) => void;
  onClose: () => void;
}

/**
 * Abre la cámara propia del dispositivo dentro de la app (sin necesidad de
 * salir del juego para usar una app de cámara/QR separada) y decodifica los
 * frames localmente con `jsQR` — nunca se sube nada, el video nunca sale
 * del dispositivo. `onScan` se dispara una vez con el texto crudo
 * decodificado; quien lo usa (la pantalla de unirse) es quien sabe cómo
 * convertir eso en un código de sala/grupo.
 */
const TITLE_ID = "jt-qr-scan-title-label";

// Glow de acento detrás de todo el diálogo (mismo criterio que el haz de
// RoomEntryModal: ancla el diálogo al resto del rediseño sin copiar el mismo
// elemento).
const CARD_CLASS =
  "relative overflow-hidden before:pointer-events-none before:absolute before:-inset-[40%] before:bg-[radial-gradient(60%_60%_at_50%_0%,color-mix(in_srgb,var(--jt-accent,#7f77dd)_30%,transparent),transparent_70%)] before:content-['']";

// Esquinas de mira, una por esquina: el visor se lee como el de una cámara de
// verdad. Cada una deja sin borde los dos lados que dan hacia el centro.
const CORNER_BASE =
  "absolute size-[26px] border-[3px] border-jt-accent-strong drop-shadow-[0_0_6px_color-mix(in_srgb,var(--jt-accent,#7f77dd)_70%,transparent)]";
const CORNERS = [
  "top-4 left-4 rounded-tl-lg border-r-0 border-b-0",
  "top-4 right-4 rounded-tr-lg border-b-0 border-l-0",
  "bottom-4 left-4 rounded-bl-lg border-t-0 border-r-0",
  "right-4 bottom-4 rounded-br-lg border-t-0 border-l-0",
];

export function QRScannerDialog({ title, onScan, onClose }: QRScannerDialogProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const frameRef = useRef<number>(0);
  const scannedRef = useRef(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia) {
        setError("Este navegador no permite usar la cámara acá");
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        if (cancelled) {
          stream.getTracks().forEach(t => t.stop());
          return;
        }
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        tick();
      } catch {
        if (!cancelled) setError("No se pudo acceder a la cámara — revisá los permisos");
      }
    }

    function tick() {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      if (!video || !canvas || scannedRef.current) return;
      if (video.readyState === video.HAVE_ENOUGH_DATA) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
          const frame = ctx.getImageData(0, 0, canvas.width, canvas.height);
          const code = jsQR(frame.data, frame.width, frame.height);
          if (code?.data) {
            scannedRef.current = true;
            onScan(code.data);
            return;
          }
        }
      }
      frameRef.current = requestAnimationFrame(tick);
    }

    start();
    return () => {
      cancelled = true;
      cancelAnimationFrame(frameRef.current);
      streamRef.current?.getTracks().forEach(t => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <DialogFrame onClose={onClose} titleId={TITLE_ID} maxWidth={340} overlayOpacity={0.85} textAlign="center" cardClassName={CARD_CLASS}>
      <p id={TITLE_ID} className="jt-text-gradient relative mb-3.5 text-[18px] font-extrabold tracking-[-0.01em]">
        {title}
      </p>
      {error ? (
        <ErrorBanner message={error} flashKey={0} variant="inline" />
      ) : (
        <div className="relative aspect-square w-full overflow-hidden rounded-[18px] border border-jt-accent-border-soft bg-black shadow-[inset_0_0_0_1px_color-mix(in_srgb,var(--jt-accent,#7f77dd)_15%,transparent)]">
          <video ref={videoRef} muted playsInline className="h-full w-full object-cover" />
          {CORNERS.map(position => (
            <div key={position} className={`${CORNER_BASE} ${position}`} />
          ))}
          {/* La línea sube y baja mientras no se detectó nada: el indicio de
              que está buscando activamente. Con movimiento reducido se queda
              quieta al medio. */}
          <div className="absolute inset-x-4 h-0.5 animate-jt-qr-sweep rounded-[2px] bg-[linear-gradient(90deg,transparent,var(--jt-accent-strong,#afa9ec),transparent)] shadow-[0_0_10px_1px_color-mix(in_srgb,var(--jt-accent,#7f77dd)_80%,transparent)] motion-reduce:top-1/2 motion-reduce:animate-none" />
        </div>
      )}
      <canvas ref={canvasRef} className="hidden" />
      <p className="relative mt-3.5 text-[13px] text-jt-muted-text">Apuntá la cámara al código QR</p>
      <Btn variant="ghost" onClick={onClose} className="relative mt-3.5">
        Cancelar
      </Btn>
    </DialogFrame>
  );
}
