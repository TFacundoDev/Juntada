import { useEffect, useRef } from "react";
import { avatarColor } from "../../../../components/ui/Avatar";
import { useTutifrutiSfxContext } from "../../hooks/tutifrutiSfxContext";
import type { ReviewVote } from "../../utils/review";

/**
 * Quién votó y qué (.voters de la referencia): un puntito por votante con el
 * color de su avatar y ✓ o ✗. Los que llegan caen con un rebote y un `pop` si
 * la tarjeta está a la vista.
 */
export function VoterDots({ votes, nameOf, animate }: { votes: readonly ReviewVote[]; nameOf: (id: string) => string; animate: boolean }) {
  const sfx = useTutifrutiSfxContext();
  const refs = useRef<Record<string, HTMLSpanElement | null>>({});
  const seen = useRef(new Set(votes.map(v => v.voterId)));

  useEffect(() => {
    const fresh = votes.filter(v => !seen.current.has(v.voterId));
    seen.current = new Set(votes.map(v => v.voterId));
    if (!animate || fresh.length === 0) return;
    sfx.play("pop");
    fresh.forEach(v =>
      refs.current[v.voterId]?.animate?.(
        [
          { transform: "translateY(-12px) scale(0)", opacity: 0 },
          { transform: "translateY(2px) scale(1.2)", opacity: 1 },
          { transform: "none" },
        ],
        { duration: 300, easing: "ease-out" },
      ),
    );
  }, [votes, animate, sfx]);

  return (
    <div className="mt-[5px] flex min-h-4 gap-[3px]">
      {votes.map(v => {
        const name = nameOf(v.voterId);
        const label = `${name}: ${v.valid ? "vale" : "no vale"}`;
        return (
          <span
            key={v.voterId}
            ref={el => {
              refs.current[v.voterId] = el;
            }}
            title={label}
            aria-label={label}
            role="img"
            className="grid size-4 place-items-center rounded-full text-[9px] font-extrabold text-tf-avatar-ink"
            // El color de cada votante sale de su avatar (runtime).
            style={{ background: avatarColor(name) }}
          >
            {v.valid ? "✓" : "✗"}
          </span>
        );
      })}
    </div>
  );
}
