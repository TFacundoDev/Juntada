import { useState, type ReactNode } from "react";
import clsx from "clsx";
import { T } from "../../theme/styles/classes";
import { StartButton } from "../../components/setup/StartButton";
import { ConfirmBackButton } from "../../components/game-kit/ConfirmBackButton";
import { RevealCountdown } from "../../components/game-kit/RevealCountdown";
import { SetupTabs, type SetupTab } from "../../components/setup/SetupTabs";
import { StickyActionBar } from "../../components/setup/StickyActionBar";
import { useColorCorrectoSfx } from "./hooks/useColorCorrectoSfx";
import { ColorCorrectoSfxContext } from "./hooks/colorCorrectoSfxContext";
import { useHideBeat } from "./hooks/useHideBeat";
import { useLocalMatch, type LocalMatch } from "./hooks/useLocalMatch";
import { hexFromHsl } from "./components/ColorPicker";
import { ColorCompareRow } from "./components/ColorCompareRow";
import { PlayersConfig } from "./components/PlayersConfig";
import { GuessTimerConfig } from "./components/GuessTimerConfig";
import { Leaderboard } from "./components/Leaderboard";
import { GameStage } from "./components/GameStage";
import { RoundIntro } from "./components/intro/RoundIntro";
import { ShowScreen } from "./components/show/ShowScreen";
import { GuessScreen } from "./components/guess/GuessScreen";
import { HandoffScreen } from "./components/local/HandoffScreen";

// ENCUENTRA EL COLOR CORRECTO — un solo dispositivo, pasándoselo por turnos.
// El estado y las reglas de turno viven en useLocalMatch; acá se decide qué
// pantalla toca.

const ROUND_OPTIONS = [3, 5, 7];

export function LocalGame() {
  const sfx = useColorCorrectoSfx();
  const match = useLocalMatch();
  return (
    <ColorCorrectoSfxContext.Provider value={sfx}>
      {match.phase === "setup" ? <LocalSetup match={match} /> : <LocalRound match={match} />}
    </ColorCorrectoSfxContext.Provider>
  );
}

function LocalSetup({ match }: { match: LocalMatch }) {
  const [setupTab, setSetupTab] = useState<SetupTab>("players");
  return (
    <div className="pb-[88px]">
      <SetupTabs tab={setupTab} onChange={setSetupTab} />
      {setupTab === "players" && <PlayersConfig names={match.names} onChange={match.setNames} />}
      {setupTab === "config" && (
        <>
          <div className={T.card}>
            <span className={T.label}>Rondas</span>
            <div className={T.segmentedControl}>
              {ROUND_OPTIONS.map(r => (
                <button key={r} className={T.segmentedOption(r === match.rounds)} onClick={() => match.setRounds(r)}>
                  {r}
                </button>
              ))}
            </div>
          </div>
          <GuessTimerConfig guessSeconds={match.guessSeconds} onChange={match.setGuessSeconds} />
        </>
      )}
      <StickyActionBar>
        <StartButton onClick={match.startGame}>Empezar a jugar</StartButton>
      </StickyActionBar>
    </div>
  );
}

function LocalRound({ match }: { match: LocalMatch }) {
  const { phase, roundNumber, playerName } = match;
  const hiding = useHideBeat(phase === "show");
  const info = { number: roundNumber, total: match.rounds };
  const turn = `${roundNumber}-${playerName}`;

  const screen = (): { key: string; wash: string | null; dim?: boolean; node: ReactNode } => {
    if (phase === "intro") return { key: `intro-${roundNumber}`, wash: null, node: <RoundIntro round={info} /> };
    if (phase === "handoff")
      return { key: `handoff-${turn}`, wash: null, node: <HandoffScreen name={playerName} onReady={match.beginTurn} /> };
    if (phase === "show" || hiding)
      return {
        key: `show-${turn}`,
        wash: hiding ? null : match.target,
        dim: true,
        node: <ShowScreen target={match.target} endsAt={match.showEndsAt} hiding={hiding} />,
      };
    if (phase === "guess")
      return {
        key: `guess-${turn}`,
        wash: hexFromHsl(match.guess),
        node: (
          <GuessScreen
            value={match.guess}
            onChange={match.setGuess}
            submitted={match.locked}
            onConfirm={match.submitGuess}
            endsAt={match.guessEndsAt}
          />
        ),
      };
    if (phase === "roundResult") return { key: `result-${roundNumber}`, wash: null, node: <LocalRoundResult match={match} /> };
    return { key: "final", wash: null, node: <LocalFinal match={match} /> };
  };

  const { key, wash, dim, node } = screen();
  return (
    <GameStage wash={wash} dim={dim} round={phase === "final" ? null : info} screenKey={key}>
      {node}
    </GameStage>
  );
}

// Resultado y final tal como estaban: los reemplazan las fases 3 y 4.
function LocalRoundResult({ match }: { match: LocalMatch }) {
  const { names, roundScores, roundNumber } = match;
  if (match.revealCount > 0) return <RevealCountdown count={match.revealCount} label="Revelando resultados..." />;
  const roundBestScore = names.length > 1 ? Math.max(...roundScores) : -1;
  return (
    <div>
      <p className={clsx(T.muted, "text-center mb-2.5")}>Ronda {roundNumber} — así quedó cada uno</p>
      {names.map((name, i) => (
        <ColorCompareRow
          key={name}
          name={name}
          target={match.target}
          guess={match.roundGuesses[i]}
          score={roundScores[i]}
          isRoundWinner={roundScores[i] === roundBestScore}
        />
      ))}
      <StartButton onClick={match.nextAfterRoundResult}>{roundNumber >= match.rounds ? "Ver resultados" : "Siguiente ronda"}</StartButton>
    </div>
  );
}

function LocalFinal({ match }: { match: LocalMatch }) {
  const standings = match.names
    .map((name, i) => {
      const playerScores = match.totals[i] ?? [];
      const total = playerScores.reduce((a, b) => a + b, 0);
      const avg = playerScores.length ? Math.round((total / playerScores.length) * 100) / 100 : 0;
      return { id: name, name, score: avg };
    })
    .sort((a, b) => b.score - a.score);

  return (
    <div>
      <Leaderboard standings={standings} finished />
      <div className="mt-3.5">
        <StartButton onClick={match.playAgain}>Jugar de nuevo</StartButton>
      </div>
      <ConfirmBackButton
        title="¿Volver a jugadores?"
        message="Se pierde el resultado de esta partida."
        confirmLabel="Volver"
        onConfirm={() => match.setPhase("setup")}
      >
        Volver a jugadores
      </ConfirmBackButton>
    </div>
  );
}
