import { useMemo } from "react";
import type { RoundViewProps } from "../../../gameTypes";
import { paletteRows, type PlayedRound } from "../../utils/final";
import { FinalScreen } from "../final/FinalScreen";
import { ResultActions } from "../result/ResultActions";

/** El final online: la paleta sale de room.roundHistory; "Nueva partida" (anfitrión) vuelve al lobby. */
export function OnlineFinal({ room, me, isHost, send }: RoundViewProps) {
  const totals = room.config.score as Record<string, number> | undefined;
  const players = useMemo(() => room.players.map(p => ({ id: p.id, name: p.name, total: totals?.[p.id] ?? 0 })), [room.players, totals]);
  const rows = useMemo(() => paletteRows(room.roundHistory as Partial<PlayedRound>[], room.players), [room.roundHistory, room.players]);

  return (
    <FinalScreen
      players={players}
      rows={rows}
      meId={me?.playerId ?? null}
      action={
        <ResultActions
          shown
          animate={false}
          next={isHost ? { label: "Nueva partida", onClick: () => send({ type: "new_game" }) } : null}
          waiting="Esperando que el anfitrión empiece otra partida"
        />
      }
    />
  );
}
