import type { TutifrutiRoundState } from "../types/roundView";
import { listNames } from "../utils/tiebreak";

/** Aviso de desempate (ronda extra entre los empatados en el primer puesto); no se muestra en una ronda común. */
export function TiebreakNotice({ round, players }: { round: TutifrutiRoundState; players: readonly { id: string; name: string }[] }) {
  if (!round.tiebreak) return null;
  const names = round.tiebreak.playerIds.map(id => players.find(p => p.id === id)?.name ?? "—");
  return (
    <div
      role="status"
      className="mx-auto mb-3 w-full max-w-[420px] rounded-2xl border border-play-card-border bg-play-surface px-4 py-3 text-center"
    >
      <p className="m-0 font-unbounded text-sm font-extrabold">
        {round.tiebreak.attempt > 1 ? "¡Siguen empatados!" : "¡Empate en el primer puesto!"}
      </p>
      <p className="m-0 mt-1 text-[13px] text-play-muted">Desempatan {listNames(names)}. Los demás miran.</p>
    </div>
  );
}
