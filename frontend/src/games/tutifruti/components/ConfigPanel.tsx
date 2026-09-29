import { useState } from "react";
import { T } from "../../../theme/styles/classes";
import { DEFAULT_CATEGORIES } from "@juntada/tutifruti-data";
import { TabRow } from "../../../components/setup/TabRow";
import type { ConfigPanelProps } from "../../gameTypes";
import type { TutifrutiConfigView } from "../types/config";
import { RulesTab } from "./config/RulesTab";
import { CategoriesTab } from "./config/CategoriesTab";
import { LettersTab } from "./config/LettersTab";

// Host-only rules editor shown in the multiplayer lobby. One card per tab
// (not one card per question) so the panel reads as a single flowing area
// instead of a stack of disconnected boxes — sections inside are split with
// thin dividers rather than separate cards.
export function ConfigPanel({ room, updateConfig }: ConfigPanelProps) {
  const [tab, setTab] = useState<"cats" | "rules" | "letters">("rules");
  const [showActive, setShowActive] = useState(false);
  const config = room.config as unknown as TutifrutiConfigView;
  const allCategories = [...DEFAULT_CATEGORIES, ...(config.customCategories || [])];
  const activeList = allCategories.filter(c => !!config.activeCategories?.[c.id]);
  const activeCount = activeList.length;
  const randomMode = !!config.randomCategoryMode;
  const randomMax = Math.max(1, Math.min(20, allCategories.length));
  const randomCount = Math.max(1, Math.min(config.randomCategoryCount || 6, randomMax));

  return (
    <div className={T.card}>
      <span className={T.label}>Configuración</span>
      <TabRow
        tabs={[
          { key: "cats", label: "Categorías" },
          { key: "letters", label: "Letras" },
          { key: "rules", label: "Reglas" },
        ]}
        active={tab}
        onChange={setTab}
        compact
      />

      <div className={T.divider} />

      <div className="flex items-center justify-between">
        <span className="text-[13px] font-bold text-[#e8e4f0]">
          {randomMode
            ? `${randomCount} categoría${randomCount === 1 ? "" : "s"} por ronda (aleatorias)`
            : activeCount === 0
              ? "Ninguna categoría activa"
              : `${activeCount} categoría${activeCount === 1 ? "" : "s"} activa${activeCount === 1 ? "" : "s"}`}
        </span>
        {!randomMode && activeCount > 0 && (
          <button
            type="button"
            onClick={() => setShowActive(v => !v)}
            className="cursor-pointer border-none bg-transparent font-[inherit] text-[13px] font-bold text-[#7F77DD]"
          >
            {showActive ? "Ocultar" : "Ver cuáles"}
          </button>
        )}
      </div>
      {!randomMode && showActive && activeCount > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-2">
          {activeList.map(c => (
            <span key={c.id} className={T.pill(true)}>
              {c.icon} {c.label}
            </span>
          ))}
        </div>
      )}

      {tab === "rules" && <RulesTab config={config} updateConfig={updateConfig} />}
      {tab === "cats" && (
        <CategoriesTab
          config={config}
          updateConfig={updateConfig}
          randomCount={randomCount}
          randomMax={randomMax}
          poolSize={allCategories.length}
        />
      )}
      {tab === "letters" && <LettersTab config={config} updateConfig={updateConfig} />}
    </div>
  );
}
