import { memo, useEffect, useRef, useState } from "react";
import clsx from "clsx";
import { Avatar } from "../../../../components/ui/Avatar";
import { useAnimationGate } from "../../../../components/game-kit/hooks/useAnimationGate";
import { useColorCorrectoSfxContext } from "../../hooks/colorCorrectoSfxContext";

export interface Rival {
  id: string;
  name: string;
  done: boolean;
}

/**
 * Los rivales mientras eligen: cada chip suma ✓, un `pop` y un saltito cuando
 * esa persona confirma. Los que ya habían confirmado al entrar (reconexión)
 * aparecen con ✓ sin festejo.
 */
export const RivalChips = memo(function RivalChips({ rivals }: { rivals: Rival[] }) {
  const sfx = useColorCorrectoSfxContext();
  const canAnimate = useAnimationGate();
  const seen = useRef(new Set(rivals.filter(r => r.done).map(r => r.id)));
  const [popped, setPopped] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    const fresh = rivals.filter(r => r.done && !seen.current.has(r.id)).map(r => r.id);
    if (fresh.length === 0) return;
    fresh.forEach(id => seen.current.add(id));
    if (!canAnimate()) return;
    sfx.play("pop");
    setPopped(prev => new Set([...prev, ...fresh]));
  }, [rivals, sfx, canAnimate]);

  if (rivals.length === 0) return null;
  return (
    <ul aria-label="Quién ya eligió" className="m-0 mb-3 flex list-none flex-wrap justify-center gap-1.5 p-0 landscape-short:col-start-1">
      {rivals.map(r => (
        <li
          key={r.id}
          className={clsx(
            "flex items-center gap-1.5 rounded-full bg-cc-chip py-1 pr-2.5 pl-1 text-[13px] font-bold",
            popped.has(r.id) && "animate-cc-chip-pop motion-reduce:animate-none",
          )}
        >
          <Avatar name={r.name} size={22} className="text-[11px]" />
          <span className="max-w-[9ch] truncate">{r.name}</span>
          {r.done && (
            <span className="ml-0.5" aria-label="ya eligió">
              ✓
            </span>
          )}
        </li>
      ))}
    </ul>
  );
});
