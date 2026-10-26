import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { hexToHsl, type ColorCorrectoPrivateRole, type ColorCorrectoRoundView } from "@juntada/color-correcto-scoring";
import type { RoundViewProps } from "../gameTypes";
import { useColorCorrectoSfx } from "./hooks/useColorCorrectoSfx";
import { ColorCorrectoSfxContext } from "./hooks/colorCorrectoSfxContext";
import { useBefore } from "./hooks/useBefore";
import { useHideBeat } from "./hooks/useHideBeat";
import { FINAL_KEY, GameStage } from "./components/GameStage";
import { RoundIntro } from "./components/intro/RoundIntro";
import { ShowScreen } from "./components/show/ShowScreen";
import { GuessScreen } from "./components/guess/GuessScreen";
import { ReconnectNotice } from "./components/guess/ReconnectNotice";
import { OnlineResult } from "./components/online/OnlineResult";
import { OnlineFinal } from "./components/online/OnlineFinal";
import { NEUTRAL_HSL, hexFromHsl } from "./components/ColorPicker";
import type { RoundInfo } from "./utils/roundText";

// Las fases en juego de Color Correcto dentro de una sala online
// (show → guess → result). Props según el contrato de games/gameTypes.ts.
export function RoundView(props: RoundViewProps) {
  const sfx = useColorCorrectoSfx();
  return (
    <ColorCorrectoSfxContext.Provider value={sfx}>
      <OnlineRound {...props} />
    </ColorCorrectoSfxContext.Provider>
  );
}

function OnlineRound(props: RoundViewProps) {
  const { room, me, myRole, isHost, send } = props;
  const round = room.round as ColorCorrectoRoundView | null;
  const role = myRole as ColorCorrectoPrivateRole | null;
  const [guessValue, setGuessValue] = useState(NEUTRAL_HSL);
  const [guessSubmitted, setGuessSubmitted] = useState(false);
  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => clearTimeout(draftTimer.current ?? undefined), []);
  // Lo que va eligiendo se manda como borrador: si se acaba el tiempo sin
  // tocar "Listo", el servidor toma ese color como su intento.
  const changeGuess = (hsl: typeof guessValue) => {
    setGuessValue(hsl);
    clearTimeout(draftTimer.current ?? undefined);
    draftTimer.current = setTimeout(() => send({ type: "draft_guess", value: hexFromHsl(hsl) }), 250);
  };
  // En qué resultado se pidió ver el final (el de la última ronda).
  const [finalOf, setFinalOf] = useState<number | null>(null);

  // Un private_role nuevo llega en cada ronda: el selector vuelve al gris.
  // Si al reconectar en plena elección ya había un intento guardado, se ve
  // bloqueado con ese color en vez del selector (reenviarlo se rechazaría).
  useEffect(() => {
    const myGuess = role?.myGuess ?? null;
    setGuessValue(myGuess ? hexToHsl(myGuess) : NEUTRAL_HSL);
    setGuessSubmitted(myGuess != null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [myRole]);

  const inIntro = useBefore(room.phase === "show" ? (round?.introEndsAt ?? null) : null);
  const hiding = useHideBeat(room.phase === "show" && !inIntro);
  // En guess el servidor ya no manda el color: se recuerda el último que se
  // mostró para que el orbe pueda disolverse mientras dura useHideBeat.
  const [shown, setShown] = useState<{ target: string; endsAt: number } | null>(null);
  if (room.phase === "show" && round?.target && shown?.target !== round.target)
    setShown({ target: round.target, endsAt: round.showEndsAt ?? Date.now() });
  const myId = me?.playerId;
  const submittedIds = round?.submittedIds;
  const rivals = useMemo(
    () => room.players.filter(p => p.id !== myId).map(p => ({ id: p.id, name: p.name, done: submittedIds?.includes(p.id) ?? false })),
    [room.players, myId, submittedIds],
  );

  if (!round) return null;
  const played = round.roundsPlayed ?? 0;
  const info: RoundInfo = {
    number: room.phase === "result" ? Math.max(1, played) : played + 1,
    total: round.playMode === "rounds" ? (round.roundLimit ?? null) : null,
  };

  const screen = (): { key: string; wash: string | null; dim?: boolean; node: ReactNode } => {
    const n = info.number;
    if (room.phase === "show" && inIntro) return { key: `intro-${n}`, wash: null, node: <RoundIntro round={info} /> };
    if ((room.phase === "show" || hiding) && shown)
      return {
        key: `show-${n}`,
        wash: hiding ? null : shown.target,
        dim: true,
        node: <ShowScreen target={shown.target} endsAt={shown.endsAt} hiding={hiding} />,
      };
    if (room.phase === "guess")
      return {
        key: `guess-${n}`,
        wash: guessSubmitted && role?.myGuess ? role.myGuess : hexFromHsl(guessValue),
        node: (
          <GuessScreen
            value={guessValue}
            onChange={changeGuess}
            submitted={guessSubmitted}
            lockedHex={guessSubmitted ? role?.myGuess : null}
            onConfirm={() => {
              clearTimeout(draftTimer.current ?? undefined);
              send({ type: "submit_guess", value: hexFromHsl(guessValue) });
              setGuessSubmitted(true);
            }}
            endsAt={round.guessEndsAt ?? null}
            rivals={rivals}
            footer={<ReconnectNotice players={room.players} isHost={isHost} onForceFinish={() => send({ type: "force_finish_round" })} />}
          />
        ),
      };
    const resultOf = room.roundHistory?.length ?? 0;
    // El anfitrión terminó la partida (modo libre): todos van directo al final.
    if (finalOf === resultOf || round?.ended) return { key: FINAL_KEY, wash: null, node: <OnlineFinal {...props} /> };
    // Una clave por ronda: la revelación corre una vez por resultado, aunque
    // lleguen actualizaciones de la sala mientras se muestra.
    return { key: `result-${resultOf}`, wash: null, node: <OnlineResult {...props} onShowFinal={() => setFinalOf(resultOf)} /> };
  };

  const { key, wash, dim, node } = screen();
  return (
    <GameStage wash={wash} dim={dim} round={key === FINAL_KEY ? null : info} screenKey={key}>
      {node}
    </GameStage>
  );
}
