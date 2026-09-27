import type { TutifrutiCategory } from "../../types/roundView";

/**
 * Categorías de la ronda con el estilo de las tarjetas `.cat` de la
 * referencia (ícono, nombre, card con borde violeta suave): una columna en
 * celular, dos desde 700px de contenedor.
 */
export function CategoryCards({ categories }: { categories: readonly TutifrutiCategory[] }) {
  if (categories.length === 0) return null;
  return (
    <ul className="mt-6 grid w-full grid-cols-1 gap-[9px] text-left @min-tf-tablet:grid-cols-2">
      {categories.map(cat => (
        <li
          key={cat.id}
          className="flex items-center gap-2.5 rounded-[14px] border border-play-card-border bg-play-card py-1.5 pr-2.5 pl-3"
        >
          <span aria-hidden="true" className="w-[26px] text-center text-xl">
            {cat.icon}
          </span>
          <span className="min-w-0 flex-1 py-0.5 pb-1 text-[17px] font-semibold text-play-ink">{cat.label}</span>
        </li>
      ))}
    </ul>
  );
}
