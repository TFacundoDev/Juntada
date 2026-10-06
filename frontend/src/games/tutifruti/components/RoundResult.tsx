import { useMemo, useRef } from "react";
import { PrimaryButton } from "../../../components/game-kit/PrimaryButton";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useAnimationGate } from "../../../components/game-kit/hooks/useAnimationGate";
import type { RoundViewProps } from "../../gameTypes";
import type { RoomPublicState } from "@juntada/shared-types";
import type { TutifrutiRoundState } from "../types/roundView";
import { useContainerWidth } from "../hooks/useContainerWidth";
import { answersMatrix, myWordChips, standings } from "../utils/results";
import { hasTopTie, tiebreakStandings, tiebreakStillTied } from "../utils/tiebreak";
import { CONTAINER_COMPU_PX } from "../utils/breakpoints";
import { RoundBadge } from "./RoundBadge";
import { MyWordChips, SECTION_LABEL } from "./results/MyWordChips";
import { AnswersMatrix } from "./results/AnswersMatrix";
import { StandingsBoard } from "./results/StandingsBoard";

// ── RESULT: mis palabras, todas las respuestas y la tabla de posiciones ──
export function RoundResult({
  room,
  round,
  meId,
  isHost,
  send,
}: {
  room: RoomPublicState;
  round: TutifrutiRoundState;
  meId: string | undefined;
  isHost: boolean;
  send: RoundViewProps["send"];
}) {
  const reduced = usePrefersReducedMotion();
  const canAnimate = useAnimationGate();
  const animate = !reduced && canAnimate();
  const rootRef = useRef<HTMLDivElement>(null);
  const wide = useContainerWidth(rootRef) >= CONTAINER_COMPU_PX;

  const score = room.config.score as Record<string, number>;
  const breakdown = round.breakdown!;
  const points = round.pointsByPlayer!;
  const chips = useMemo(() => myWordChips(round.categories, breakdown, meId), [round.categories, breakdown, meId]);
  // En un desempate solo juegan (y se muestran) los empatados; los demás miran.
  const tiebreakIds = round.tiebreak?.playerIds;
  const players = useMemo(
    () => (tiebreakIds ? room.players.filter(p => tiebreakIds.includes(p.id)) : room.players),
    [room.players, tiebreakIds],
  );
  const rows = useMemo(() => answersMatrix(round.categories, players, breakdown, points), [round.categories, players, breakdown, points]);
  // Fijadas al mostrarse: la tabla anima de "antes" a "después" una sola vez.
  const table = useMemo(
    () => (tiebreakIds ? tiebreakStandings(room.players, tiebreakIds, points) : standings(room.players, score, points)),
    [round.roundNumber], // eslint-disable-line react-hooks/exhaustive-deps
  );
  // Última ronda común con empate arriba: se viene el desempate. En el desempate, ¿siguen empatados?
  const comingTiebreak = round.isFinalRound && !round.tiebreak && hasTopTie(table.after);
  const stillTied = tiebreakStillTied(round);

  const onlinePlayers = room.players.filter(p => p.online);
  const finalVotes = onlinePlayers.filter(p => round.finalVotes?.[p.id]).length;
  const votedFinal = Boolean(meId && round.finalVotes?.[meId]);

  return (
    <div ref={rootRef}>
      <RoundBadge round={round} />
      <div className="flex flex-col gap-1.5 @min-tf-compu:grid @min-tf-compu:grid-cols-[minmax(0,1fr)_380px] @min-tf-compu:items-start @min-tf-compu:gap-6">
        <div>
          <h2 className="mt-2 mb-0.5 text-center font-unbounded text-2xl font-extrabold @min-tf-compu:text-left">
            {round.tiebreak ? "Puntos del desempate" : `Puntos de la ronda ${round.roundNumber}`}
          </h2>
          <p className="mb-3.5 text-center text-sm text-play-muted @min-tf-compu:text-left">Letra {round.letter}</p>
          <MyWordChips chips={chips} animate={animate} />
          <AnswersMatrix categories={round.categories} rows={rows} wide={wide} animate={animate} />
        </div>
        <div className="@min-tf-compu:sticky @min-tf-compu:top-[var(--jt-content-pad-top)] @min-tf-compu:rounded-[20px] @min-tf-compu:border @min-tf-compu:border-play-card-border @min-tf-compu:bg-play-surface @min-tf-compu:p-[18px]">
          <div className={SECTION_LABEL}>Tabla</div>
          <StandingsBoard before={table.before} after={table.after} meId={meId} counting startDelayMs={700 + chips.length * 90}>
            {round.isFinalRound ? (
              // Votación como el "Ver podio" de Rayado: se abren cuando todos los conectados lo pidieron.
              votedFinal ? (
                <p className="text-center text-sm text-play-muted">{`Listo — esperando a los demás (${finalVotes}/${onlinePlayers.length})`}</p>
              ) : (
                <>
                  {(comingTiebreak || stillTied) && (
                    <p role="status" className="mb-2 text-center text-sm text-play-muted">
                      {stillTied
                        ? "Siguen empatados en el primer puesto: hay otro desempate."
                        : "Empate en el primer puesto: se juega un desempate."}
                    </p>
                  )}
                  <PrimaryButton weight="bold" onClick={() => send({ type: "show_final_standings" })}>
                    {stillTied ? "Otro desempate" : "Ver resultados finales"}
                  </PrimaryButton>
                </>
              )
            ) : isHost ? (
              <PrimaryButton weight="bold" onClick={() => send({ type: "start_round" })}>
                Otra ronda
              </PrimaryButton>
            ) : (
              <p className="text-center text-sm text-play-muted">Esperando a que el anfitrión inicie una nueva ronda...</p>
            )}
          </StandingsBoard>
        </div>
      </div>
    </div>
  );
}
