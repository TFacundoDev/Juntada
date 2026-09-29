import { useLayoutEffect, useRef } from "react";

const TAG = "rounded-full px-[7px] py-0.5 text-[11px] font-bold";

/** Etiquetas de una palabra en la revisión (.tags de la referencia); nada si no hay ninguna. */
export function ReviewTags({
  mine,
  duplicate,
  wrongLetter,
  unique,
  letter,
  animate,
}: {
  mine: boolean;
  duplicate: boolean;
  wrongLetter: boolean;
  unique: boolean;
  letter: string;
  animate: boolean;
}) {
  if (!mine && !duplicate && !wrongLetter && !unique) return null;
  return (
    <div className="mt-[3px] flex flex-wrap gap-[5px]">
      {mine && <span className={`${TAG} bg-[rgba(93,202,165,0.15)] text-play-mint`}>tuya</span>}
      {duplicate && <span className={`${TAG} bg-[rgba(239,159,39,0.15)] text-tf-orange`}>repetida · ½</span>}
      {wrongLetter && <span className={`${TAG} bg-[rgba(226,75,74,0.15)] text-tf-bad-light`}>no empieza con {letter}</span>}
      {unique && <UniqueTag animate={animate} />}
    </div>
  );
}

// "¡única! · 20": dorada con un brillo que la recorre; aparece con un pop.
function UniqueTag({ animate }: { animate: boolean }) {
  const ref = useRef<HTMLSpanElement>(null);
  useLayoutEffect(() => {
    if (animate)
      ref.current?.animate?.([{ transform: "scale(0)" }, { transform: "scale(1.2)" }, { transform: "scale(1)" }], { duration: 350 });
    // Solo al aparecer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <span
      ref={ref}
      className={`${TAG} animate-tf-shimmer bg-[linear-gradient(90deg,var(--color-play-warn),var(--color-tf-shine),var(--color-play-warn))] bg-[length:200%_100%] text-tf-slam-stroke motion-reduce:animate-none`}
    >
      ¡única! · 20
    </span>
  );
}
