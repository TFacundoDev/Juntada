import { useEffect, useRef, useState } from "react";
import { INTRO_MS, randomTargetColor, scoreGuess, SHOW_SECONDS } from "@juntada/color-correcto-scoring";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import { NEUTRAL_HSL, hexFromHsl } from "../components/ColorPicker";
import type { Phase } from "../types/localGame";
import type { PlayedRound } from "../utils/final";

const SHOW_DURATION_MS = SHOW_SECONDS * 1000;
// Lo que dura el rebote del panel al confirmar antes de pasar el celular.
const CONFIRM_BEAT_MS = 250;

/**
 * Estado y reglas de turno del modo local (un solo dispositivo, pasándoselo):
 * cada ronda tiene un único color, cada jugador lo ve y elige en su turno, y
 * recién cuando jugaron todos se revelan los puntajes juntos.
 */
export function useLocalMatch() {
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState<Phase>("setup");
  const [names, setNames] = useState(["Jugador 1"]);
  const [rounds, setRounds] = useState(5);
  const [guessSeconds, setGuessSeconds] = useState(0);

  const [roundNumber, setRoundNumber] = useState(1);
  const [playerIndex, setPlayerIndex] = useState(0);
  const [target, setTarget] = useState("#808080");
  const [guess, setGuess] = useState(NEUTRAL_HSL);
  const [locked, setLocked] = useState(false);
  const [roundGuesses, setRoundGuesses] = useState<string[]>([]);
  const [totals, setTotals] = useState<number[][]>([]);
  // Cada ronda jugada, para la paleta del final (ids = posición del jugador).
  const [history, setHistory] = useState<PlayedRound[]>([]);
  const [showEndsAt, setShowEndsAt] = useState(0);
  const [guessEndsAt, setGuessEndsAt] = useState<number | null>(null);

  useEffect(() => {
    if (phase !== "intro") return;
    const id = setTimeout(() => setPhase("handoff"), INTRO_MS);
    return () => clearTimeout(id);
  }, [phase]);

  useEffect(() => {
    if (phase !== "show") return;
    const id = setTimeout(() => setPhase("guess"), Math.max(0, showEndsAt - Date.now()));
    return () => clearTimeout(id);
  }, [phase, showEndsAt]);

  // Siempre apunta al confirmGuess más reciente, así el reloj de abajo lo
  // llama sin rearmarse (y reiniciarse) cada vez que se mueve un deslizador.
  const confirmGuessRef = useRef<() => void>(() => {});

  // Con tiempo configurado, al vencer confirma lo que haya elegido.
  useEffect(() => {
    if (phase !== "guess" || guessSeconds <= 0) {
      setGuessEndsAt(null);
      return;
    }
    setGuessEndsAt(Date.now() + guessSeconds * 1000);
    const id = setTimeout(() => confirmGuessRef.current(), guessSeconds * 1000);
    return () => clearTimeout(id);
  }, [phase, guessSeconds]);

  const startNewRound = (r: number) => {
    setRoundNumber(r);
    setPlayerIndex(0);
    setTarget(randomTargetColor());
    setGuess(NEUTRAL_HSL);
    setRoundGuesses([]);
    setPhase("intro");
  };

  const confirmGuess = () => {
    // El reloj y el rebote de "Es este" pueden vencer casi juntos: cuenta el primero.
    if (phase !== "guess") return;
    setLocked(false);
    setRoundGuesses(g => {
      const next = [...g];
      next[playerIndex] = hexFromHsl(guess);
      return next;
    });
    if (playerIndex + 1 < names.length) {
      setPlayerIndex(playerIndex + 1);
      setGuess(NEUTRAL_HSL);
      setPhase("handoff");
    } else {
      setPhase("roundResult");
    }
  };
  confirmGuessRef.current = confirmGuess;

  const roundScores = roundGuesses.map(g => scoreGuess(target, g));

  return {
    phase,
    setPhase,
    names,
    setNames,
    rounds,
    setRounds,
    guessSeconds,
    setGuessSeconds,
    roundNumber,
    playerName: names[playerIndex],
    target,
    guess,
    setGuess,
    locked,
    roundGuesses,
    roundScores,
    totals,
    history,
    showEndsAt,
    guessEndsAt,
    startGame: () => {
      setTotals(names.map(() => []));
      setHistory([]);
      startNewRound(1);
    },
    beginTurn: () => {
      setShowEndsAt(Date.now() + SHOW_DURATION_MS);
      setPhase("show");
    },
    /** "Es este": se bloquea, rebota el panel y recién ahí pasa el turno. */
    submitGuess: () => {
      setLocked(true);
      setTimeout(() => confirmGuessRef.current(), reduced ? 0 : CONFIRM_BEAT_MS);
    },
    nextAfterRoundResult: () => {
      setTotals(t => t.map((row, i) => [...row, roundScores[i]]));
      setHistory(h => [
        ...h,
        {
          target,
          guesses: Object.fromEntries(roundGuesses.map((g, i) => [String(i), g])),
          scores: Object.fromEntries(roundScores.map((sc, i) => [String(i), sc])),
        },
      ]);
      if (roundNumber >= rounds) setPhase("final");
      else startNewRound(roundNumber + 1);
    },
    /** "Nueva partida": vuelve a armar jugadores y configuración, como el lobby online. */
    newGame: () => setPhase("setup"),
  };
}

export type LocalMatch = ReturnType<typeof useLocalMatch>;
