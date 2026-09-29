import { useMemo } from "react";
import type { ColorCorrectoReveal, ColorCorrectoRoundView } from "@juntada/color-correcto-scoring";
import { LeaveToLobbyButton } from "../../../../components/game-kit/LeaveToLobbyButton";
import type { RoundViewProps } from "../../../gameTypes";
import type { ResultPlayer } from "../../types/result";
import { ResultScreen } from "../result/ResultScreen";
import { ResultActions } from "../result/ResultActions";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** El resultado online: arma los datos de la sala para ResultScreen y sus acciones. */
export function OnlineResult({ room, me, wordReveal, isHost, send, onShowFinal }: RoundViewProps & { onShowFinal: () => void }) {
  const round = room.round as ColorCorrectoRoundView;
  const target = (wordReveal as ColorCorrectoReveal | null)?.target ?? round.target ?? "#808080";
  const gameOver = round.playMode === "rounds" && (round.roundsPlayed ?? 0) >= (round.roundLimit ?? Infinity);
  const totals = room.config.score as Record<string, number> | undefined;

  const players = useMemo<ResultPlayer[]>(
    () =>
      room.players.map(p => {
        const score = round.scores?.[p.id] ?? null;
        const after = round2(totals?.[p.id] ?? 0);
        return { id: p.id, name: p.name, guess: round.guesses?.[p.id] ?? null, score, before: round2(after - (score ?? 0)), after };
      }),
    [room.players, round.scores, round.guesses, totals],
  );

  return (
    <ResultScreen
      target={target}
      players={players}
      meId={me?.playerId ?? null}
      actions={(shown, animate) => (
        <ResultActions
          shown={shown}
          animate={animate}
          next={
            // En la última ronda todos pueden pasar a ver el final.
            gameOver
              ? { label: "Ver cómo terminó", onClick: onShowFinal }
              : isHost
                ? { label: "Siguiente ronda", onClick: () => send({ type: "start_round" }) }
                : null
          }
          waiting="Esperando que el anfitrión inicie otra ronda"
        >
          <LeaveToLobbyButton groupCode={room.groupCode} send={send} />
        </ResultActions>
      )}
    />
  );
}
