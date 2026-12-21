import { useEffect, useMemo, useState } from "react";
import { PrimaryButton } from "../../../components/game-kit/PrimaryButton";
import type { RoundViewProps } from "../../gameTypes";
import type { TutifrutiRoundState } from "../types/roundView";
import { RoundBadge } from "./RoundBadge";
import { TiebreakNotice } from "./TiebreakNotice";
import { tiedPlayerControlsLetter } from "../utils/tiebreak";
import { LetterDraw } from "./draw/LetterDraw";
import { RerollButton } from "./draw/RerollButton";
import { lettersFromHistory } from "../utils/usedLetters";
import { markDrawn, wasDrawn } from "../utils/drawMemory";

// Cuánto gira como mínimo la ruleta antes de frenar en la letra nueva,
// aunque el servidor responda antes — sin esto, en una red rápida el giro
// casi ni se nota y se pierde el factor sorpresa.
const MIN_SPIN_MS = 750;

// ── SETUP: sorteo de la letra; el anfitrión puede cambiarla y la confirma ──
export function SetupPhase({ room, me, isHost, send }: Pick<RoundViewProps, "room" | "isHost" | "send"> & { me?: RoundViewProps["me"] }) {
  const round = room.round as TutifrutiRoundState;
  const controlsLetter = isHost || tiedPlayerControlsLetter(round, room.hostId, me?.playerId);
  // La ruleta gira una vez por ronda; al recargar o reconectar se ve la insignia directo.
  const [spinOnMount] = useState(() => !wasDrawn(room.code, round.roundNumber));
  useEffect(() => markDrawn(room.code, round.roundNumber), [room.code, round.roundNumber]);

  // Mientras `pending`, la ruleta gira en loop. Se apaga cuando pasaron los
  // MIN_SPIN_MS *y* la letra del servidor ya cambió, lo que tarde más.
  const [pending, setPending] = useState(false);
  const [minSpinDone, setMinSpinDone] = useState(true);
  const [letterAtClick, setLetterAtClick] = useState(round.letter);
  useEffect(() => {
    if (pending && minSpinDone && round.letter !== letterAtClick) setPending(false);
  }, [pending, minSpinDone, round.letter, letterAtClick]);

  const handleReroll = () => {
    setLetterAtClick(round.letter);
    setPending(true);
    setMinSpinDone(false);
    setTimeout(() => setMinSpinDone(true), MIN_SPIN_MS);
    send({ type: "confirm_letter", reroll: true });
  };

  const usedLetters = useMemo(() => lettersFromHistory(room.roundHistory), [room.roundHistory]);

  return (
    <div className="flex min-h-[calc(100vh-140px)] flex-col supports-[height:100dvh]:min-h-[calc(100dvh-140px)]">
      <RoundBadge round={round} />
      <div className="flex flex-1 flex-col items-center justify-center">
        <TiebreakNotice round={round} players={room.players} />
        <LetterDraw
          letter={round.letter}
          drawId={`${round.roundNumber}-${round.rerollsUsed}`}
          looping={pending}
          spinOnMount={spinOnMount}
          usedLetters={usedLetters}
          footer={
            round.rerollsUsed > 0 && (
              <p className="mt-2.5 text-[13px] text-play-muted">
                Letra cambiada {round.rerollsUsed} {round.rerollsUsed === 1 ? "vez" : "veces"}
              </p>
            )
          }
          actions={
            controlsLetter ? (
              <>
                <PrimaryButton weight="bold" onClick={() => send({ type: "confirm_letter" })} disabled={pending}>
                  Confirmar y empezar
                </PrimaryButton>
                <RerollButton onClick={handleReroll} disabled={pending} />
              </>
            ) : (
              <p className="text-[15px] text-play-muted">
                {round.tiebreak ? "Esperando que confirmen la letra…" : "Esperando que el anfitrión confirme la letra…"}
              </p>
            )
          }
        />
      </div>
    </div>
  );
}
