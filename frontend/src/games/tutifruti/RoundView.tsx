import { useEffect, useRef, useState, type ReactNode } from "react";
import "./css/index.css";
import type { RoundViewProps } from "../gameTypes";
import type { TutifrutiRoundState } from "./types/roundView";
import { SetupPhase } from "./components/SetupPhase";
import { WritingPhase } from "./components/WritingPhase";
import { ReviewPhase } from "./components/ReviewPhase";
import { ResultPhase } from "./components/ResultPhase";
import { ScreenSwap } from "../../components/game-kit/ScreenSwap";
import { TUTIFRUTI_SCREEN_SWAP } from "./utils/screenSwapTiming";
import { RoundIntro } from "./components/RoundIntro";
import { ReviewIntro } from "./components/ReviewIntro";
import { LetterBackdrop } from "./components/LetterBackdrop";
import { useTutifrutiSfx } from "./hooks/useTutifrutiSfx";
import { TutifrutiSfxContext } from "./hooks/tutifrutiSfxContext";

export function RoundView(props: RoundViewProps) {
  const sfx = useTutifrutiSfx();
  // Fondo y sonido montados una vez para toda la partida, fuera de las
  // transiciones de fase (PhaseReveal anima `transform`, que atraparía el
  // `fixed` del fondo).
  return (
    <TutifrutiSfxContext.Provider value={sfx}>
      <LetterBackdrop />
      <div className="relative z-[1] font-figtree @container">
        <PhaseView {...props} />
      </div>
    </TutifrutiSfxContext.Provider>
  );
}

function PhaseView({ room, me, myPlayer, myRole, isHost, send }: RoundViewProps): ReactNode {
  // Ambas cuentas regresivas son puramente visuales (el servidor ya movió
  // room.phase en cuanto corresponde) — este estado retiene el swap a la
  // fase de verdad mientras se muestran. Solo se disparan en la transición
  // exacta que les toca, no en cualquier otro cambio hacia esa fase.
  const prevPhaseRef = useRef(room.phase);
  const [showWritingIntro, setShowWritingIntro] = useState(false);
  const [showReviewIntro, setShowReviewIntro] = useState(false);
  useEffect(() => {
    if (prevPhaseRef.current === "setup" && room.phase === "writing") setShowWritingIntro(true);
    if (prevPhaseRef.current === "writing" && room.phase === "review") setShowReviewIntro(true);
    prevPhaseRef.current = room.phase;
  }, [room.phase]);

  if (!room.round) return null;
  const round = room.round as TutifrutiRoundState;

  // Qué pantalla toca y con qué clave: al cambiar la clave, ScreenSwap hace
  // la transición show() de la referencia (sale la vieja, entra la nueva).
  const phaseScreen = (): { key: string; node: ReactNode } => {
    if (room.phase === "writing" && showWritingIntro)
      return { key: "writing-intro", node: <RoundIntro round={round} onDone={() => setShowWritingIntro(false)} /> };
    if (room.phase === "review" && showReviewIntro)
      return { key: "review-intro", node: <ReviewIntro onDone={() => setShowReviewIntro(false)} /> };
    if (room.phase === "setup") return { key: "setup", node: <SetupPhase room={room} isHost={isHost} send={send} /> };
    if (room.phase === "writing")
      return { key: "writing", node: <WritingPhase room={room} me={me} myPlayer={myPlayer} myRole={myRole} isHost={isHost} send={send} /> };
    if (room.phase === "review") return { key: "review", node: <ReviewPhase room={room} me={me} send={send} /> };
    if (room.phase === "result") return { key: "result", node: <ResultPhase room={room} isHost={isHost} send={send} /> };
    return { key: "none", node: null };
  };
  const { key: screenKey, node: screen } = phaseScreen();

  return (
    <ScreenSwap timing={TUTIFRUTI_SCREEN_SWAP} screenKey={screenKey}>
      {screen}
    </ScreenSwap>
  );
}
