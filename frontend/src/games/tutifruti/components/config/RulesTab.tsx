import clsx from "clsx";
import { T } from "../../../../theme/styles/classes";
import type { TutifrutiConfigView, UpdateConfig } from "../../types/config";
import { SegmentedPair } from "./SegmentedPair";

/** Pestaña "Reglas": rondas, cómo termina la ronda, tiempo y si se ve el autor en la revisión. */
export function RulesTab({ config, updateConfig }: { config: TutifrutiConfigView; updateConfig: UpdateConfig }) {
  return (
    <>
      <div className={T.divider} />
      <span className={T.label}>Rondas: {config.rounds}</span>
      <p className={clsx(T.muted, "mt-1 mb-2 leading-[1.4]")}>Cuántas rondas se juegan en total.</p>
      <input
        type="range"
        min="1"
        max="15"
        step="1"
        value={config.rounds}
        onChange={e => updateConfig({ rounds: +e.target.value })}
        className="w-full"
      />

      <div className={T.divider} />
      <SegmentedPair
        label="¿Cómo termina la ronda?"
        options={[
          { value: "timer", label: "Por tiempo" },
          { value: "basta", label: 'Por "¡Basta!"' },
        ]}
        value={config.endMode}
        onChange={v => updateConfig({ endMode: v })}
        hint={
          config.endMode === "basta"
            ? "La ronda termina apenas alguien complete todas las categorías y grite '¡Basta!'."
            : "La ronda termina cuando se acaba el tiempo, sin importar quién haya terminado."
        }
      />

      <div className={T.divider} />
      <span className={T.label}>Tiempo por ronda: {config.endMode === "basta" ? "No aplica" : `${config.roundTime}s`}</span>
      <p className={clsx(T.muted, "mt-1 mb-2 leading-[1.4]")}>Cuánto dura cada ronda antes de cortar.</p>
      <input
        type="range"
        min="30"
        max="240"
        step="15"
        value={config.roundTime}
        disabled={config.endMode === "basta"}
        onChange={e => updateConfig({ roundTime: +e.target.value })}
        className={T.rangeInput(config.endMode === "basta")}
      />

      <div className={T.divider} />
      <SegmentedPair
        label="Autor de cada palabra"
        options={[
          { value: false, label: "Oculto" },
          { value: true, label: "Visible" },
        ]}
        value={!!config.showAuthor}
        onChange={v => updateConfig({ showAuthor: v })}
        hint={
          config.showAuthor
            ? "Durante la revisión se ve quién escribió cada palabra."
            : "Durante la revisión no se ve quién escribió cada palabra — solo la palabra y los votos."
        }
      />
    </>
  );
}
