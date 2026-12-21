import { useEffect, useState } from "react";
import clsx from "clsx";
import { useAnimationGate } from "../../../../components/game-kit/hooks/useAnimationGate";
import { useColorCorrectoSfxContext } from "../../hooks/colorCorrectoSfxContext";
import { CENTERED_COLUMN, SCREEN_HEIGHT } from "../../utils/layout";
import { Orb } from "./Orb";
import { ShowCountdown } from "./ShowCountdown";

interface ShowScreenProps {
  target: string;
  endsAt: number;
  /** El color se está disolviendo (useHideBeat). */
  hiding: boolean;
}

/** "Memorizalo": el color a recordar, con su cuenta regresiva. */
export function ShowScreen({ target, endsAt, hiding }: ShowScreenProps) {
  const sfx = useColorCorrectoSfxContext();
  const canAnimate = useAnimationGate();
  // Solo cuando el color aparece en vivo; al reconectar se muestra quieto.
  const [live] = useState(canAnimate);

  useEffect(() => {
    if (live) sfx.play("pad");
    // Una vez por color.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      aria-label="Memorizá el color"
      className={clsx(
        SCREEN_HEIGHT,
        CENTERED_COLUMN,
        "flex flex-col justify-between pb-3.5 text-center",
        "landscape-short:grid landscape-short:grid-cols-[1fr_auto] landscape-short:content-center landscape-short:items-center landscape-short:gap-x-8 landscape-short:gap-y-5",
      )}
    >
      <div className="pt-[18px] landscape-short:col-start-1 landscape-short:pt-0">
        <h2 className="m-0 font-instrument text-[40px] font-normal leading-[1.05]">Memorizalo</h2>
        <p className="mt-1.5 mb-0 font-semibold text-cc-fg-soft">En unos segundos desaparece</p>
      </div>
      <Orb color={target} hiding={hiding} animateIn={live} />
      <div className="landscape-short:col-start-1">
        <ShowCountdown endsAt={endsAt} />
      </div>
    </section>
  );
}
