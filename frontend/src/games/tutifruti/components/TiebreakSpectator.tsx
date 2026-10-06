import type { RoomPublicState } from "@juntada/shared-types";
import type { TutifrutiRoundState } from "../types/roundView";
import { RoundBadge } from "./RoundBadge";
import { TiebreakNotice } from "./TiebreakNotice";
import { RivalsList, type RivalProgress } from "./writing/RivalsList";
import { BadgeBox, LetterBadge } from "./draw/LetterBadge";

/**
 * Pantalla de quien no empató mientras los empatados escriben o revisan:
 * ve la letra y cómo avanzan, pero no escribe ni vota.
 */
export function TiebreakSpectator({ room, round }: { room: RoomPublicState; round: TutifrutiRoundState }) {
  const total = round.categories.length;
  const reviewing = room.phase === "review";
  const rivals: RivalProgress[] = (round.tiebreak?.playerIds ?? []).map(id => {
    const player = room.players.find(p => p.id === id);
    return {
      id,
      name: player?.name ?? "—",
      progress: reviewing ? total : (round.progressByPlayer?.[id] ?? 0),
      done: reviewing || Boolean(player?.ready),
    };
  });
  const confirmed = rivals.filter(r => round.reviewConfirmed?.[r.id]).length;

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col supports-[height:100dvh]:min-h-[calc(100dvh-140px)]">
      <RoundBadge round={round} />
      <div className="flex flex-1 flex-col items-center justify-center gap-4">
        <TiebreakNotice round={round} players={room.players} />
        <BadgeBox>
          <LetterBadge>{round.letter}</LetterBadge>
        </BadgeBox>
        <p role="status" aria-live="polite" className="m-0 text-center text-[15px] text-play-muted">
          {reviewing
            ? `Estás mirando el desempate · revisando las respuestas (${confirmed}/${rivals.length} confirmaron)`
            : "Estás mirando el desempate · están escribiendo…"}
        </p>
        <div className="w-full max-w-[420px]">
          <RivalsList rivals={rivals} total={total} />
        </div>
      </div>
    </div>
  );
}
