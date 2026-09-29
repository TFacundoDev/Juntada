import { useMemo } from "react";
import { PrimaryButton } from "../../../components/game-kit/PrimaryButton";
import { PodiumBoard, type ScoreboardEntry } from "../../../components/game-kit/PodiumBoard";
import type { RoundViewProps } from "../../gameTypes";
import type { RoomPublicState } from "@juntada/shared-types";

/**
 * Tabla final de la partida: podio con los primeros 3 puestos (top 3)
 * y el resto de la tabla abajo, con "Nueva partida" para el anfitrión.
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
  const score = room.config.score as Record<string, number> | undefined;
  const entries: ScoreboardEntry[] = useMemo(
    () =>
      room.players.map(p => ({
        id: p.id,
        name: p.name,
        score: score?.[p.id] ?? 0,
        isMe: p.id === meId,
      })),
    [room.players, score, meId],
  );

  return (
    <div className="mx-auto max-w-[520px]">
      <h2 className="mt-2 mb-4 text-center font-unbounded text-2xl font-extrabold">
        <span aria-hidden="true">🏆 </span>Fin del juego
      </h2>
      <PodiumBoard entries={entries} />
      <div className="mt-6">
        {isHost ? (
          <PrimaryButton weight="bold" onClick={() => send({ type: "new_game" })}>
            Nueva partida
          </PrimaryButton>
        ) : (
          <p className="text-center text-sm text-play-muted">Esperando a que el anfitrión arranque una partida nueva.</p>
        )}
      </div>
    </div>
  );
}
