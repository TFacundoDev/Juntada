import { useState } from "react";
import clsx from "clsx";
import { DEFAULT_CATEGORIES } from "@juntada/tutifruti-data";
import { T } from "../../../../theme/styles/classes";
import { Btn } from "../../../../components/ui/Btn";
import type { TutifrutiConfigView, UpdateConfig } from "../../types/config";
import { PageNumbers } from "../PageNumbers";
import { CategoryChip } from "../CategoryChip";
import { SegmentedPair } from "./SegmentedPair";

// DEFAULT_CATEGORIES alone is well over 100 entries — showing them all in one
// long wrapping list meant scrolling a long way down just to find one to
// toggle. Paged instead, same idea as a search results list.
const CATEGORIES_PER_PAGE = 20;

/** Pestaña "Categorías": a mano o al azar, las propias (agregar/quitar) y las de por defecto. */
export function CategoriesTab({
  config,
  updateConfig,
  randomCount,
  randomMax,
  poolSize,
}: {
  config: TutifrutiConfigView;
  updateConfig: UpdateConfig;
  randomCount: number;
  randomMax: number;
  poolSize: number;
}) {
  const [newCat, setNewCat] = useState("");
  const [page, setPage] = useState(0);
  const randomMode = !!config.randomCategoryMode;
  const customCategories = config.customCategories || [];
  const pageCount = Math.ceil(DEFAULT_CATEGORIES.length / CATEGORIES_PER_PAGE);
  const currentPage = Math.min(page, pageCount - 1);
  const paged = DEFAULT_CATEGORIES.slice(currentPage * CATEGORIES_PER_PAGE, (currentPage + 1) * CATEGORIES_PER_PAGE);
  const toggleCategory = (id: string) =>
    updateConfig({ activeCategories: { ...config.activeCategories, [id]: !config.activeCategories?.[id] } });

  const anyActive = Object.values(config.activeCategories ?? {}).some(Boolean);
  const clearCategories = () =>
    updateConfig({ activeCategories: Object.fromEntries(Object.keys(config.activeCategories ?? {}).map(id => [id, false])) });

  const addCustomCategory = () => {
    const label = newCat.trim();
    if (!label) return;
    const id = `custom_${Date.now()}`;
    updateConfig({ customCategories: [...customCategories, { id, label }], activeCategories: { ...config.activeCategories, [id]: true } });
    setNewCat("");
  };

  return (
    <>
      <div className={T.divider} />
      <SegmentedPair
        label="¿Cómo se eligen las categorías?"
        options={[
          { value: false, label: "Elegir a mano" },
          { value: true, label: "Aleatorias" },
        ]}
        value={randomMode}
        onChange={v => updateConfig({ randomCategoryMode: v })}
        hint={
          randomMode
            ? "Cada ronda sortea sola una cantidad fija de categorías de entre todas las disponibles (más las que agregues abajo) — una forma más rápida de armar la partida."
            : "Elegís vos qué categorías entran, tildándolas una por una más abajo."
        }
      />

      {randomMode && (
        <>
          <div className={T.divider} />
          <span className={T.label}>Cantidad de categorías por ronda: {randomCount}</span>
          <p className={clsx(T.muted, "mt-1 mb-2 leading-[1.4]")}>
            Cuántas categorías salen sorteadas en cada ronda (de un total de {poolSize} disponibles).
          </p>
          <input
            type="range"
            min="1"
            max={randomMax}
            step="1"
            value={randomCount}
            onChange={e => updateConfig({ randomCategoryCount: +e.target.value })}
            className="w-full"
          />
        </>
      )}

      <div className={T.divider} />
      <span className={T.label}>Agregar categoría</span>
      <p className={clsx(T.muted, "mt-1 mb-3 leading-[1.4]")}>
        {randomMode
          ? "Sumá una categoría propia — entra al pool del que se sortea cada ronda, junto con todas las de por defecto."
          : "Sumá una categoría propia, además de las de abajo."}
      </p>
      {/* flex-wrap + min-w en el input: sin esto, en un contenedor angosto el
          botón "Agregar" le comía casi todo el ancho al input; con flex-wrap
          el botón pasa a su propia línea en vez de aplastarlo. */}
      <div className="flex flex-wrap gap-2">
        <input
          className={clsx(T.input, "min-w-[140px] flex-1")}
          placeholder="Nueva categoría..."
          value={newCat}
          onChange={e => setNewCat(e.target.value)}
          onKeyDown={e => {
            if (e.key === "Enter") addCustomCategory();
          }}
        />
        <Btn variant="ghost" onClick={addCustomCategory} className="w-auto px-[18px] py-[11px]">
          Agregar
        </Btn>
      </div>

      {customCategories.length > 0 && (
        <>
          <div className={T.divider} />
          <span className={T.label}>Tus categorías</span>
          <p className={clsx(T.muted, "mb-3.5 leading-[1.4]")}>
            {randomMode
              ? "Ya entran todas al sorteo — tocá la × para sacar alguna."
              : "Las que agregaste vos, siempre a mano sin importar la página."}
          </p>
          <div className="flex flex-wrap gap-2.5">
            {customCategories.map(cat => (
              <CategoryChip
                key={cat.id}
                cat={cat}
                active={randomMode ? true : !!config.activeCategories?.[cat.id]}
                onToggle={randomMode ? () => {} : () => toggleCategory(cat.id)}
                onRemove={() => updateConfig({ customCategories: customCategories.filter(c => c.id !== cat.id) })}
              />
            ))}
          </div>
        </>
      )}

      {!randomMode && (
        <>
          <div className={T.divider} />
          <div className="flex items-center justify-between gap-2">
            <span className={clsx(T.label, "mb-0")}>Categorías</span>
            <Btn variant="ghost" onClick={clearCategories} disabled={!anyActive} className="w-auto px-3.5 py-2 text-sm">
              Quitar todas
            </Btn>
          </div>
          <p className={clsx(T.muted, "mt-1 mb-3.5 leading-[1.4]")}>Tocá una categoría para activarla o desactivarla en la partida.</p>
          {pageCount > 1 && <PageNumbers pageCount={pageCount} currentPage={currentPage} onChange={setPage} />}
          <div className="flex flex-wrap gap-2.5">
            {paged.map(cat => (
              <CategoryChip key={cat.id} cat={cat} active={!!config.activeCategories?.[cat.id]} onToggle={() => toggleCategory(cat.id)} />
            ))}
          </div>
        </>
      )}
    </>
  );
}
