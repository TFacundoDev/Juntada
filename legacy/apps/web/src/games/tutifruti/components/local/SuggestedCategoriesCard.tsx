import { useState } from "react";
import clsx from "clsx";
import { DEFAULT_CATEGORIES } from "@juntada/tutifruti-data";
import { T } from "../../../../theme/styles/classes";
import { PageNumbers } from "../PageNumbers";
import { CategoryChip } from "../CategoryChip";

// Same reasoning as the online ConfigPanel: DEFAULT_CATEGORIES alone is well
// over 100 entries, too long a list to scroll through just to toggle one.
const CATEGORIES_PER_PAGE = 20;

/** Card "Categorías sugeridas" del modo local: cuáles se muestran junto a la letra. */
export function SuggestedCategoriesCard({ enabled, onToggle }: { enabled: Record<string, boolean>; onToggle: (id: string) => void }) {
  const [page, setPage] = useState(0);
  const activeCount = DEFAULT_CATEGORIES.filter(c => enabled[c.id]).length;
  const pageCount = Math.ceil(DEFAULT_CATEGORIES.length / CATEGORIES_PER_PAGE);
  const currentPage = Math.min(page, pageCount - 1);
  const paged = DEFAULT_CATEGORIES.slice(currentPage * CATEGORIES_PER_PAGE, (currentPage + 1) * CATEGORIES_PER_PAGE);

  return (
    <div className={clsx(T.card, "mt-4")}>
      <div className="flex items-center justify-between">
        <span className={T.label}>Categorías sugeridas</span>
        <span className="text-xs font-bold text-jt-muted-text">
          {activeCount} activa{activeCount === 1 ? "" : "s"}
        </span>
      </div>
      <p className={clsx(T.muted, "mt-1 mb-3.5 leading-[1.4]")}>Tocá una categoría para activarla o desactivarla.</p>
      {activeCount === 0 && (
        <p className="mb-3.5 text-xs text-jt-warn-text">
          No hay ninguna categoría activa — no van a tener nada sugerido para completar con la letra.
        </p>
      )}
      {pageCount > 1 && <PageNumbers pageCount={pageCount} currentPage={currentPage} onChange={setPage} />}
      <div className="flex flex-wrap gap-2.5">
        {paged.map(cat => (
          <CategoryChip key={cat.id} cat={cat} active={!!enabled[cat.id]} onToggle={() => onToggle(cat.id)} />
        ))}
      </div>
    </div>
  );
}
