import { useMemo } from "react";
import type { LocalMatch } from "../../hooks/useLocalMatch";
import type { ResultPlayer } from "../../types/result";
import { ResultScreen } from "../result/ResultScreen";
import { ResultActions } from "../result/ResultActions";

const round2 = (n: number) => Math.round(n * 100) / 100;

/** El resultado de una ronda en local: los mismos efectos que online, sin "vos". */
export function LocalRoundResult({ match }: { match: LocalMatch }) {
  const { names, roundGuesses, roundScores, totals, roundNumber, rounds } = match;
  const players = useMemo<ResultPlayer[]>(
    () =>
      names.map((name, i) => {
        const before = round2((totals[i] ?? []).reduce((a, b) => a + b, 0));
        const score = roundScores[i] ?? null;
        return { id: String(i), name, guess: roundGuesses[i] ?? null, score, before, after: round2(before + (score ?? 0)) };
      }),
    [names, roundGuesses, roundScores, totals],
  );

  return (
    <ResultScreen
      target={match.target}
      players={players}
      meId={null}
      actions={(shown, animate) => (
        <ResultActions
          shown={shown}
          animate={animate}
          next={{ label: roundNumber >= rounds ? "Ver cómo terminó" : "Siguiente ronda", onClick: match.nextAfterRoundResult }}
        />
      )}
    />
  );
}
