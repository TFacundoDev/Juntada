import { useMemo, useState } from "react";
import { ConfirmDialog } from "../../../../components/dialogs/ConfirmDialog";
import type { ColorCorrectoReveal, ColorCorrectoRoundView } from "@juntada/color-correcto-scoring";
import type { RoundViewProps } from "../../../gameTypes";
import type { ResultPlayer } from "../../types/result";
import { ResultScreen } from "../result/ResultScreen";
import { ResultActions } from "../result/ResultActions";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** El resultado online: arma los datos de la sala para ResultScreen y sus acciones. */
export function OnlineResult({ room, me, wordReveal, isHost, send, onShowFinal }: RoundViewProps & { onShowFinal: () => void }) {
  const round = room.round as ColorCorrectoRoundView;
  const target = (wordReveal as ColorCorrectoReveal | null)?.target ?? round.target ?? "#808080";
  // Por rondas termina sola al llegar al límite; en modo libre, cuando el
  // anfitrión la cierra (end_match).
  const gameOver = round.ended === true || (round.playMode === "rounds" && (round.roundsPlayed ?? 0) >= (round.roundLimit ?? Infinity));
  const canEnd = isHost && !gameOver && round.playMode !== "rounds";
  const [confirmingEnd, setConfirmingEnd] = useState(false);
  const votes = round.nextVotes ?? [];
  const tally = `${votes.length}/${round.nextVotesNeeded ?? 1}`;
  const voted = me?.playerId != null && votes.includes(me.playerId);
  const nextRoundVote = {
    label: voted ? `Esperando votos · ${tally}` : `Siguiente ronda · ${tally}`,
    onClick: () => send({ type: "vote_next_round" }),
    disabled: voted,
  };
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
    <>
      <ResultScreen
        target={target}
        players={players}
        meId={me?.playerId ?? null}
        actions={(shown, animate) => (
          <ResultActions
            shown={shown}
            animate={animate}
            // En la última ronda todos pueden pasar a ver el final; si no, la
            // siguiente se vota (arranca con la mitad de los conectados).
            next={gameOver ? { label: "Ver cómo terminó", onClick: onShowFinal } : nextRoundVote}
            secondary={canEnd ? { label: "Terminar", onClick: () => setConfirmingEnd(true) } : null}
          />
        )}
      />
      {confirmingEnd && (
        <ConfirmDialog
          title="¿Terminar la partida?"
          message="No se juegan más rondas: todos pasan a ver cómo terminó, y desde ahí se puede empezar una nueva."
          confirmLabel="Terminar partida"
          onConfirm={() => {
            setConfirmingEnd(false);
            send({ type: "end_match" });
          }}
          onCancel={() => setConfirmingEnd(false)}
        />
      )}
    </>
  );
}
