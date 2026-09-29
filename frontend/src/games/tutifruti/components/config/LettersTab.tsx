import clsx from "clsx";
import { LETTERS } from "@juntada/tutifruti-data";
import { T } from "../../../../theme/styles/classes";
import type { TutifrutiConfigView, UpdateConfig } from "../../types/config";

/** Pestaña "Letras": qué letras pueden salir en el sorteo. */
export function LettersTab({ config, updateConfig }: { config: TutifrutiConfigView; updateConfig: UpdateConfig }) {
  const activeLetterCount = LETTERS.filter(l => !!config.enabledLetters?.[l]).length;
  const toggleLetter = (l: string) => updateConfig({ enabledLetters: { ...config.enabledLetters, [l]: !config.enabledLetters?.[l] } });
  return (
    <>
      <div className={T.divider} />
      <div className="flex items-center justify-between">
        <span className={T.label}>Letras</span>
        <span className="text-xs font-bold text-[#9089c0]">
          {activeLetterCount} activa{activeLetterCount === 1 ? "" : "s"}
        </span>
      </div>
      <p className={clsx(T.muted, "mt-1 mb-3.5 leading-[1.4]")}>
        Tocá una letra para activarla o desactivarla — ya vienen preseleccionadas las más comunes.
      </p>
      {activeLetterCount === 0 && <p className="mb-3.5 text-xs text-[#E2C44A]">Activá al menos una letra para poder empezar una ronda.</p>}
      <div className="flex flex-wrap gap-2">
        {LETTERS.map(l => {
          const active = !!config.enabledLetters?.[l];
          return (
            <button key={l} type="button" aria-pressed={active} onClick={() => toggleLetter(l)} className={T.letterTile(active)}>
              {l}
            </button>
          );
        })}
      </div>
    </>
  );
}
