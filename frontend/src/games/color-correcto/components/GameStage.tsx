import type { ReactNode } from "react";
import { ScreenSwap } from "../../../components/game-kit/ScreenSwap";
import { COLOR_CORRECTO_FINAL_SWAP, COLOR_CORRECTO_SCREEN_SWAP } from "../utils/screenSwapTiming";
import type { RoundInfo } from "../utils/roundText";
import { ColorWash } from "./ColorWash";
import { RoundHeader } from "./RoundHeader";

/** Clave de pantalla del final (online y local la usan igual). */
export const FINAL_KEY = "final";

interface GameStageProps {
  /** Color que tiñe el fondo (null = oscuro) y si va oscurecido. */
  wash: string | null;
  dim?: boolean;
  round: RoundInfo | null;
  /** Al cambiar, ScreenSwap hace la transición show() de la referencia. */
  screenKey: string;
  children: ReactNode;
}

/**
 * Escenario común de online y local: el fondo que se tiñe (fuera de
 * ScreenSwap, que anima `transform` y atraparía su `fixed`), la fila de ronda
 * y silencio, y el contenedor sobre el que se miden los cortes del juego.
 */
export function GameStage({ wash, dim, round, screenKey, children }: GameStageProps) {
  return (
    <ColorWash color={wash} dim={dim}>
      <div className="@container font-figtree">
        <RoundHeader round={round} />
        <ScreenSwap screenKey={screenKey} timing={screenKey === FINAL_KEY ? COLOR_CORRECTO_FINAL_SWAP : COLOR_CORRECTO_SCREEN_SWAP}>
          {children}
        </ScreenSwap>
      </div>
    </ColorWash>
  );
}
