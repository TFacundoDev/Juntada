import { memo, useRef } from "react";
import clsx from "clsx";
import { Avatar } from "../../../../components/ui/Avatar";
import type { Guesser } from "../../utils/result";

interface ViewerChipsProps {
  /** Ya ordenados por nota. */
  players: Guesser[];
  meId: string | null;
  focus: string | null;
  onFocus: (id: string) => void;
  onCycle: (dir: 1 | -1) => string | null;
}

/**
 * Un chip por jugador para elegir de quién ver la comparación (radiogroup:
 * ← → cambian y el foco del teclado acompaña). En celular solo avatar y nota;
 * el nombre, solo en el elegido.
 */
export const ViewerChips = memo(function ViewerChips({ players, meId, focus, onFocus, onCycle }: ViewerChipsProps) {
  const refs = useRef(new Map<string, HTMLButtonElement>());
  return (
    <div
      role="radiogroup"
      aria-label="Ver la comparación de cada jugador"
      className="mb-1.5 flex flex-wrap justify-center gap-1.5 animate-cc-viewer motion-reduce:animate-none @max-cc-celu:flex-nowrap"
      onKeyDown={e => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const next = onCycle(e.key === "ArrowRight" ? 1 : -1);
        if (next) refs.current.get(next)?.focus();
      }}
    >
      {players.map(p => {
        const checked = p.id === focus;
        const name = p.id === meId ? "Vos" : p.name;
        return (
          <button
            key={p.id}
            ref={el => {
              if (el) refs.current.set(p.id, el);
              else refs.current.delete(p.id);
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={`${name}: ${p.score.toFixed(2)}`}
            tabIndex={checked ? 0 : -1}
            onClick={() => onFocus(p.id)}
            className={clsx(
              "flex min-w-0 cursor-pointer items-center gap-1.5 rounded-full border-[1.5px] py-[3px] pr-2.5 pl-[3px] text-[13px] font-bold text-white transition-[border-color,background-color,transform] duration-200 active:scale-95",
              "focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-white @max-cc-celu:gap-[5px] @max-cc-celu:pr-2",
              checked ? "border-white bg-white/12" : "border-white/14 bg-black/18",
            )}
          >
            <Avatar name={p.name} size={24} className="text-[11px]" />
            <span className={clsx("max-w-[10ch] truncate", !checked && "@max-cc-celu:hidden")}>{name}</span>
            <small className="font-extrabold text-cc-ok tabular-nums">{p.score.toFixed(1)}</small>
          </button>
        );
      })}
    </div>
  );
});
