import { memo, useEffect, useRef } from "react";
import clsx from "clsx";
import { Avatar } from "../../../../components/ui/Avatar";
import { avatarBgClass } from "../../utils/avatarColorClass";
import { useAnimationGate } from "../../../../components/game-kit/hooks/useAnimationGate";
import { usePrefersReducedMotion } from "../../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useTutifrutiSfxContext } from "../../hooks/tutifrutiSfxContext";
import { rivalStatus } from "../../utils/writing";

/**
 * Un rival mientras escribe (.rival de la referencia): avatar y nombre, un
 * puntito por categoría que se llena con el progreso real del servidor y,
 * cuando termina, borde verde, "listo ✓", un `pop` y un saltito.
 */
export const RivalChip = memo(function RivalChip({
  name,
  progress,
  total,
  done,
}: {
  name: string;
  progress: number;
  total: number;
  done: boolean;
}) {
  const sfx = useTutifrutiSfxContext();
  const canAnimate = useAnimationGate();
  const reduced = usePrefersReducedMotion();
  const chipRef = useRef<HTMLDivElement>(null);
  const pipRefs = useRef<(HTMLElement | null)[]>([]);
  const shown = useRef({ progress, done });

  useEffect(() => {
    const before = shown.current;
    shown.current = { progress, done };
    if (!canAnimate() || reduced) return;
    for (let i = before.progress; i < Math.min(progress, total); i++) {
      pipRefs.current[i]?.animate?.([{ transform: "scale(0)" }, { transform: "scale(1.6)" }, { transform: "scale(1)" }], { duration: 280 });
    }
    if (done && !before.done) {
      sfx.play("pop");
      chipRef.current?.animate?.([{ transform: "scale(1)" }, { transform: "scale(1.06)" }, { transform: "scale(1)" }], { duration: 300 });
    }
  }, [progress, done, total, canAnimate, reduced, sfx]);

  return (
    <div
      ref={chipRef}
      className={clsx(
        "flex min-w-0 flex-1 items-center gap-[7px] rounded-xl border bg-play-card px-2 py-[7px] transition-[border-color] duration-300 @max-tf-chico:justify-center @min-tf-chico:min-w-[100px] @min-tf-compu:min-w-0",
        done ? "border-play-mint" : "border-play-card-border",
      )}
    >
      <Avatar name={name} size={24} />
      <div className="min-w-0">
        <div className="truncate text-xs font-semibold @max-tf-chico:hidden">
          {name}
          {done && <span className="text-play-mint @min-tf-compu:hidden"> ✓</span>}
        </div>
        <div className="mt-[3px] flex gap-[3px]" aria-label={rivalStatus(progress, total, done)}>
          {Array.from({ length: total }, (_, i) => (
            <i
              key={i}
              ref={el => {
                pipRefs.current[i] = el;
              }}
              // Cada puntito lleno va en el color del avatar del jugador.
              className={clsx("block size-[7px] rounded-[2px]", i < progress ? avatarBgClass(name) : "bg-[rgba(127,119,221,0.2)]")}
            />
          ))}
        </div>
      </div>
      <span className="ml-auto hidden text-[11px] font-bold whitespace-nowrap text-play-muted @min-tf-compu:block">
        {rivalStatus(progress, total, done)}
      </span>
    </div>
  );
});
