import clsx from "clsx";
import { LETTERS } from "@juntada/tutifruti-data";
import { T } from "../../../../theme/styles/classes";

/** Card "Letras" del modo local: qué letras pueden salir en el sorteo. */
export function LetterToggleGrid({ enabled, onToggle }: { enabled: Record<string, boolean>; onToggle: (letter: string) => void }) {
  const activeCount = LETTERS.filter(l => enabled[l]).length;
  return (
    <div className={clsx(T.card, "mt-4")}>
      <div className="flex items-center justify-between">
        <span className={T.label}>Letras</span>
        <span className="text-xs font-bold text-jt-muted-text">
          {activeCount} activa{activeCount === 1 ? "" : "s"}
        </span>
      </div>
      <p className={clsx(T.muted, "mt-1 mb-3.5 leading-[1.4]")}>
        Tocá una letra para activarla o desactivarla — ya vienen preseleccionadas las más comunes.
      </p>
      <div className="grid grid-cols-[repeat(auto-fill,minmax(40px,1fr))] gap-2 sm:grid-cols-[repeat(auto-fill,minmax(48px,1fr))]">
        {LETTERS.map(l => {
          const active = !!enabled[l];
          return (
            <button
              key={l}
              type="button"
              aria-pressed={active}
              onClick={() => onToggle(l)}
              className={clsx(
                "jt-btn-anim h-10 cursor-pointer rounded-[10px] font-[inherit] text-[15px] font-bold transition-all duration-150",
                active
                  ? "border border-jt-accent-border-soft bg-linear-135/srgb from-jt-accent to-jt-accent-strong text-white shadow-[0_3px_14px_var(--color-jt-accent-border-soft)]"
                  : "border border-white/[0.12] bg-white/[0.04] text-jt-muted-text shadow-none",
              )}
            >
              {l}
            </button>
          );
        })}
      </div>
    </div>
  );
}
