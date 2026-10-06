import { useEffect, useMemo, useState } from "react";
import { GameScreenLayout } from "../../../components/game-kit/GameScreenLayout";
import { useAnimationGate } from "../../../components/game-kit/hooks/useAnimationGate";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useTutifrutiSfxContext } from "../hooks/tutifrutiSfxContext";
import { Confetti } from "./results/Confetti";
import { PrimaryButton } from "../../../components/game-kit/PrimaryButton";
import { PodiumBoard, rankEntries, type ScoreboardEntry } from "../../../components/game-kit/PodiumBoard";
import type { TutifrutiRoundState } from "../types/roundView";
import { tiebreakWinnerId } from "../utils/tiebreak";
import type { RoundViewProps } from "../../gameTypes";
import type { RoomPublicState } from "@juntada/shared-types";

/**
 * Tabla final de la partida: podio con los primeros 3 puestos (top 3)
 * y el resto de la tabla abajo. Si gané: fanfarria, vibración y confeti (si no,
 * un sello); "Jugar de nuevo" queda fijo abajo para el anfitrión.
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
  // Con un desempate, el ganador va primero entre los que empataron el puntaje.
  const winnerByTiebreak = tiebreakWinnerId(room.round as TutifrutiRoundState);
  const entries: ScoreboardEntry[] = useMemo(
    () =>
      room.players.map(p => ({
        id: p.id,
        name: p.name,
        score: score?.[p.id] ?? 0,
        isMe: p.id === meId,
        tiebreakWin: p.id === winnerByTiebreak,
      })),
    [room.players, score, meId, winnerByTiebreak],
  );

  const sfx = useTutifrutiSfxContext();
  const reduced = usePrefersReducedMotion();
  const canAnimate = useAnimationGate();
  const [confetti, setConfetti] = useState(false);
  const winner = useMemo(() => rankEntries(entries)[0], [entries]);

  // Una sola vez, al aparecer la tabla final.
  useEffect(() => {
    if (!canAnimate()) return;
    if (winner?.isMe) {
      sfx.play("fanfare");
      sfx.vibrate([30, 40, 30, 40, 80]);
      if (!reduced) setConfetti(true);
    } else sfx.play("stampOk");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <GameScreenLayout
      center={
        <div className="mx-auto w-full max-w-[520px]">
          <h2 className="mt-2 mb-4 text-center font-unbounded text-2xl font-extrabold">
            <span aria-hidden="true">🏆 </span>Fin del juego
          </h2>
          <PodiumBoard entries={entries} />
          {confetti && <Confetti />}
        </div>
      }
      stickyBottom={
        isHost ? (
          <PrimaryButton weight="bold" onClick={() => send({ type: "new_game" })}>
            Jugar de nuevo
          </PrimaryButton>
        ) : (
          <p className="m-0 text-center text-sm text-play-muted">Esperando a que el anfitrión arranque una partida nueva.</p>
        )
      }
    />
  );
}
