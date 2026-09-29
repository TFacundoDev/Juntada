import clsx from "clsx";
import { StickyActionBar } from "../../../../components/setup/StickyActionBar";
import { bastaButtonLabel } from "../../utils/writing";

// Botón grande de la escritura (.basta de la referencia): verde con brillo que
// late cuando se puede tocar; apagado con borde punteado cuando no.
const BUTTON =
  "relative w-full cursor-pointer rounded-2xl border-0 bg-linear-135/srgb from-tf-cta-from to-tf-cta-to p-4 font-unbounded text-xl font-extrabold text-white shadow-[0_10px_30px_-6px_rgba(29,158,117,0.55)] landscape-short:rounded-xl landscape-short:p-2.5 landscape-short:text-base disabled:cursor-default disabled:border disabled:border-dashed disabled:border-play-card-border disabled:bg-none disabled:bg-play-surface disabled:font-figtree disabled:text-sm disabled:font-semibold disabled:text-play-muted disabled:shadow-none landscape-short:disabled:bg-[rgba(23,19,41,0.95)] landscape-short:disabled:text-xs";
// Brillo pulsante: la sombra vive en un ::after y lo que late es su opacidad (sin repintar la sombra).
const GLOW =
  "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:opacity-0 after:shadow-[0_10px_40px_2px_rgba(93,202,165,0.7)] after:content-[''] after:animate-tf-glowpulse motion-reduce:after:animate-none";

/**
 * Barra de abajo de la escritura, sticky como último elemento del flujo:
 * en modo ¡Basta! el botón se habilita con todas las categorías completas;
 * en modo tiempo es "Ya terminé". Desde 1000px va dentro de la barra lateral;
 * en celular horizontal, compacta a la derecha.
 */
export function BastaBar({
  endMode,
  filled,
  total,
  iAmDone,
  readyCount,
  onlineCount,
  onBasta,
  onDone,
}: {
  endMode: "timer" | "basta";
  filled: number;
  total: number;
  iAmDone: boolean;
  readyCount: number;
  onlineCount: number;
  onBasta: () => void;
  onDone: () => void;
}) {
  const complete = filled >= total;
  return (
    <StickyActionBar
      placement="flow"
      className="order-last -mx-4 bg-[linear-gradient(transparent,var(--jt-bg)_35%)] px-4 pt-3 pb-[calc(14px+env(safe-area-inset-bottom))] @min-tf-tablet:px-[max(16px,calc(50%-244px))] @min-tf-compu:static @min-tf-compu:order-none @min-tf-compu:m-0 @min-tf-compu:bg-none @min-tf-compu:p-0 landscape-short:m-0 landscape-short:mt-auto landscape-short:w-[300px] landscape-short:self-end landscape-short:bg-none landscape-short:px-0 landscape-short:pt-1.5 landscape-short:pb-2.5"
    >
      <p className="mb-1.5 text-center text-xs font-bold text-play-muted landscape-short:hidden">
        {filled}/{total} completas
      </p>
      {endMode === "basta" ? (
        <button type="button" disabled={!complete} onClick={onBasta} className={clsx(BUTTON, complete && GLOW)}>
          {bastaButtonLabel(filled, total)}
        </button>
      ) : iAmDone ? (
        <p className="m-0 text-center text-sm font-semibold text-play-mint">Marcaste que ya terminaste — esperando a los demás</p>
      ) : (
        <button type="button" onClick={onDone} className={clsx(BUTTON, GLOW)}>
          Ya terminé
        </button>
      )}
      {endMode === "timer" && (
        <p className="mt-1.5 text-center text-xs font-bold text-play-muted">
          {readyCount} de {onlineCount} jugadores ya terminaron
        </p>
      )}
      {endMode === "basta" && (
        <p className="mt-1.5 hidden text-center text-[11px] text-play-muted @min-tf-compu:block">
          <Kbd>Enter</Kbd> siguiente categoría · <Kbd>Ctrl</Kbd>+<Kbd>Enter</Kbd> ¡Basta!
        </p>
      )}
    </StickyActionBar>
  );
}

function Kbd({ children }: { children: string }) {
  return <kbd className="rounded border border-play-card-border px-1 font-figtree text-[10px] font-bold">{children}</kbd>;
}
