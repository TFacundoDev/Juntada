import clsx from "clsx";
import { PrimaryButton } from "../../../../components/game-kit/PrimaryButton";
import { CENTERED_COLUMN, SCREEN_HEIGHT } from "../../utils/layout";

/** Modo local: pasarle el celular al siguiente jugador antes de que vea el color. */
export function HandoffScreen({ name, onReady }: { name: string; onReady: () => void }) {
  return (
    <section className={clsx(SCREEN_HEIGHT, CENTERED_COLUMN, "flex flex-col justify-center gap-8 pb-3.5 text-center")}>
      <div>
        <p className="m-0 font-semibold text-cc-muted">Pasale el celular a</p>
        <h2 className="mt-1 mb-0 break-words font-instrument text-[56px] font-normal leading-[1.05]">{name}</h2>
        <p className="mt-3 mb-0 text-cc-fg-soft">Tocá cuando estés listo para ver el color.</p>
      </div>
      <PrimaryButton onClick={onReady}>Ver el color</PrimaryButton>
    </section>
  );
}
