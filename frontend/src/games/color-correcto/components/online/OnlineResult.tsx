import clsx from "clsx";
import { T } from "../../../../theme/styles/classes";
import { StartButton } from "../../../../components/setup/StartButton";
import { LeaveToLobbyButton } from "../../../../components/game-kit/LeaveToLobbyButton";
import { RevealCountdown, useRevealCountdown } from "../../../../components/game-kit/RevealCountdown";
import type { ColorCorrectoReveal, ColorCorrectoRoundView } from "@juntada/color-correcto-scoring";
import type { RoundViewProps } from "../../../gameTypes";
import { ColorCompareRow } from "../ColorCompareRow";
import { Leaderboard } from "../Leaderboard";

// Resultado online tal como estaba antes del rediseño: lo reemplaza la
// revelación nueva de la fase 3 (docs/color-correcto-plan.md).
export function OnlineResult({ room, me, wordReveal, isHost, send }: RoundViewProps) {
  const revealCount = useRevealCountdown(room.roundHistory?.length ?? 0);
  const round = room.round as ColorCorrectoRoundView;
  const reveal = wordReveal as ColorCorrectoReveal | null;
  const target = reveal?.target ?? round.target ?? "#808080";
  const scores = round.scores || {};
  const guesses = round.guesses || {};
  const myId = me?.playerId;
  const roundScores = Object.values(scores);
  const roundBestScore = roundScores.length > 0 ? Math.max(...roundScores) : -1;
  const gameOver = round.playMode === "rounds" && (round.roundsPlayed ?? 0) >= (round.roundLimit ?? Infinity);

  if (revealCount > 0) return <RevealCountdown count={revealCount} label="Revelando el color..." />;

  const score = room.config.score as Record<string, number>;
  const standings = room.players
    .map(p => ({ id: p.id, name: p.name, score: score?.[p.id] || 0, online: p.online }))
    .sort((a, b) => b.score - a.score);

  return (
    <div>
      <Leaderboard standings={standings} finished={gameOver} />
      <p className={clsx(T.muted, "mx-0 mt-3.5 mb-2.5 text-center")}>Así quedó cada uno</p>
      {room.players.map(p => (
        <ColorCompareRow
          key={p.id}
          name={p.name}
          target={target}
          guess={guesses[p.id]}
          score={scores[p.id]}
          highlight={p.id === myId}
          isRoundWinner={scores[p.id] === roundBestScore}
        />
      ))}
      {isHost &&
        (gameOver ? (
          <StartButton onClick={() => send({ type: "new_game" })}>Nueva partida</StartButton>
        ) : (
          <StartButton onClick={() => send({ type: "start_round" })}>Nueva ronda</StartButton>
        ))}
      <LeaveToLobbyButton groupCode={room.groupCode} send={send} />
      {!isHost && (
        <div className={clsx(T.card, "mt-3.5 text-center")}>
          <p className="m-0 text-sm text-[#9089c0]">Esperando que el anfitrión inicie otra ronda</p>
        </div>
      )}
    </div>
  );
}
