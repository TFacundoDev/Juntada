import { useMemo } from "react";
import type { LocalMatch } from "../../hooks/useLocalMatch";
import { paletteRows } from "../../utils/final";
import { FinalScreen } from "../final/FinalScreen";
import { ResultActions } from "../result/ResultActions";

/** El final local: totales sumados, la paleta de todas las rondas y "Nueva partida". */
export function LocalFinal({ match }: { match: LocalMatch }) {
  const { names, totals, history } = match;
  const players = useMemo(
    () => names.map((name, i) => ({ id: String(i), name, total: Math.round((totals[i] ?? []).reduce((a, b) => a + b, 0) * 100) / 100 })),
    [names, totals],
  );
  const rows = useMemo(() => paletteRows(history, players), [history, players]);

  return (
    <FinalScreen
      players={players}
      rows={rows}
      meId={null}
      action={<ResultActions shown animate={false} next={{ label: "Nueva partida", onClick: match.newGame }} />}
    />
  );
}
