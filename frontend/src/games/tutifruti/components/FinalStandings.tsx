import { useMemo } from "react";
import { PrimaryButton } from "../../../components/game-kit/PrimaryButton";
import type { RoundViewProps } from "../../gameTypes";
import type { RoomPublicState } from "@juntada/shared-types";
import { standings } from "../utils/results";
import { StandingsBoard } from "./results/StandingsBoard";

/**
 * Tabla final de la partida: el mismo tablero de posiciones que cada ronda
 * (filas, corona y confeti si ganaste), con los totales finales y "Nueva
 * partida" para el anfitrión.
 */
export function FinalStandings({
  room,
  meId,
  isHost,
  send,
}: {
  room: RoomPublicState;
  meId: string | undefined;
  isHost: boolean;
  send: RoundViewProps["send"];
}) {
  const score = room.config.score as Record<string, number>;
  const { after } = useMemo(() => standings(room.players, score, {}), [room.players, score]);

  return (
    <div className="mx-auto max-w-[520px]">
      <h2 className="mt-2 mb-4 text-center font-unbounded text-2xl font-extrabold">
        <span aria-hidden="true">🏆 </span>Fin del juego
      </h2>
      <StandingsBoard before={after} after={after} meId={meId} counting={false} startDelayMs={300}>
        {isHost ? (
          <PrimaryButton weight="bold" onClick={() => send({ type: "new_game" })}>
            Nueva partida
          </PrimaryButton>
        ) : (
          <p className="text-center text-sm text-play-muted">Esperando a que el anfitrión arranque una partida nueva.</p>
        )}
      </StandingsBoard>
    </div>
  );
}
