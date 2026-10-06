import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import type { RoundViewProps } from "../gameTypes";
import type { TutifrutiRoundState } from "./types/roundView";
import { SetupPhase } from "./components/SetupPhase";
import { WritingPhase } from "./components/WritingPhase";
import { ReviewPhase } from "./components/ReviewPhase";
import { ResultPhase } from "./components/ResultPhase";
import { ScreenSwap } from "../../components/game-kit/ScreenSwap";
import { TUTIFRUTI_SCREEN_SWAP } from "./utils/screenSwapTiming";
import { RoundIntro } from "./components/RoundIntro";
import { SlamOverlay } from "./components/writing/SlamOverlay";
import { slamText, type SlamText } from "./utils/writing";
import { isTiebreakSpectator } from "./utils/tiebreak";
import { TiebreakSpectator } from "./components/TiebreakSpectator";
import { useAnimationGate } from "../../components/game-kit/hooks/useAnimationGate";
import { LetterBackdrop } from "./components/LetterBackdrop";
import { useTutifrutiSfx } from "./hooks/useTutifrutiSfx";
import { TutifrutiSfxContext } from "./hooks/tutifrutiSfxContext";

export function RoundView(props: RoundViewProps) {
  const sfx = useTutifrutiSfx();
  // La pantalla del juego: tiembla con el golpe de fin de escritura.
  const gameRef = useRef<HTMLDivElement>(null);
  // Fondo y sonido montados una vez para toda la partida, fuera de las
  // transiciones de fase (ScreenSwap anima `transform`, que atraparía el
  // `fixed` del fondo).
  return (
    <TutifrutiSfxContext.Provider value={sfx}>
      <LetterBackdrop />
      <div ref={gameRef} className="relative z-[1] font-figtree @container">
        <PhaseView {...props} gameRef={gameRef} />
      </div>
    </TutifrutiSfxContext.Provider>
  );
}

function PhaseView({
  room,
  me,
  myPlayer,
  myRole,
  isHost,
  send,
  gameRef,
}: RoundViewProps & { gameRef: RefObject<HTMLDivElement> }): ReactNode {
  // La cuenta 3-2-1 y el golpe son puramente visuales (el servidor ya movió
  // room.phase en cuanto corresponde) — este estado retiene el swap a la
  // fase de verdad mientras se muestran. Solo se disparan en la transición
  // en vivo que les toca: al reconectar ya en escritura o en revisión, no.
  const canAnimate = useAnimationGate();
  const prevPhaseRef = useRef(room.phase);
  const [showWritingIntro, setShowWritingIntro] = useState(false);
  const [slam, setSlam] = useState<SlamText | null>(null);
  // Desempate en curso y yo no empaté: solo miro (ver TiebreakSpectator).
  const spectating = Boolean(room.round) && isTiebreakSpectator(room.round as TutifrutiRoundState, me?.playerId);
  useEffect(() => {
    if (prevPhaseRef.current === "setup" && room.phase === "writing") setShowWritingIntro(true);
    if (prevPhaseRef.current === "writing" && room.phase === "review" && canAnimate() && !spectating) {
      const round = room.round as TutifrutiRoundState;
      const online = room.players.filter(p => p.online);
      setSlam(
        slamText({
          bastaBy: round.bastaBy,
          meId: me?.playerId,
          bastaName: room.players.find(p => p.id === round.bastaBy)?.name,
          allReady: round.endMode === "timer" && online.length > 0 && online.every(p => p.ready),
        }),
      );
    }
    prevPhaseRef.current = room.phase;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [room.phase]);

  if (!room.round) return null;
  const round = room.round as TutifrutiRoundState;

  // Qué pantalla toca y con qué clave: al cambiar la clave, ScreenSwap hace
  // la transición show() de la referencia (sale la vieja, entra la nueva).
  const phaseScreen = (): { key: string; node: ReactNode } => {
    if (room.phase === "writing" && showWritingIntro)
      return { key: "writing-intro", node: <RoundIntro round={round} onDone={() => setShowWritingIntro(false)} /> };
    if (spectating && (room.phase === "writing" || room.phase === "review"))
      return { key: "tiebreak-watch", node: <TiebreakSpectator room={room} round={round} /> };
    if (room.phase === "setup") return { key: "setup", node: <SetupPhase room={room} me={me} isHost={isHost} send={send} /> };
    // Durante el golpe la escritura sigue detrás, bloqueada: mismo elemento y
    // misma clave que mientras se escribía, así no se remonta ni pierde lo tipeado.
    if (room.phase === "writing" || (room.phase === "review" && slam))
      return {
        key: "writing",
        node: (
          <>
            <WritingPhase room={room} me={me} myPlayer={myPlayer} myRole={myRole} isHost={isHost} send={send} />
            {slam && <SlamOverlay text={slam} shakeRef={gameRef} onDone={() => setSlam(null)} />}
          </>
        ),
      };
    if (room.phase === "review") return { key: "review", node: <ReviewPhase room={room} me={me} send={send} /> };
    if (room.phase === "result") return { key: "result", node: <ResultPhase room={room} me={me} isHost={isHost} send={send} /> };
    return { key: "none", node: null };
  };
  const { key: screenKey, node: screen } = phaseScreen();

  return (
    <ScreenSwap timing={TUTIFRUTI_SCREEN_SWAP} screenKey={screenKey}>
      {screen}
    </ScreenSwap>
  );
}
