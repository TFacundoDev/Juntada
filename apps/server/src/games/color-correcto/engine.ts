// ─── Encuentra el Color Correcto — Game Engine ──────────────────────────────
// dialed.gg-style color memory game, online version: a target color is shown
// to everyone at once, then hidden. Every player independently submits their
// best guess with a color picker, and each guess is scored 0-10 by how
// close it landed. Unlike Sintonía there's no single "psychic" role — it's a
// simultaneous free-for-all every round, same as everyone racing the clock.
//
// Phases: show (target visible to all, timed) -> guess (target hidden,
// everyone submits) -> result (scores revealed, scoreboard updated).
// start_round always re-enters "show" with a fresh target. If the room is
// configured to play a fixed number of rounds, it refuses once that count is
// reached — "new_game" resets score/history and starts fresh.

import { ROOM_PHASE, type Room } from "@juntada/shared-types";
import { ENGINE_ERRORS, type GameEngine } from "../engineTypes";
import {
  HEX_RE,
  INTRO_MS,
  randomTargetColor,
  scoreGuess,
  SHOW_SECONDS,
  type ColorCorrectoPrivateRole,
  type ColorCorrectoReveal,
  type ColorCorrectoRoundView,
} from "@juntada/color-correcto-scoring";

// Fases propias de este juego (las genéricas — lobby, round, result — vienen de
// ROOM_PHASE): `phase` es `string` suelto en shared-types, así que un typo en
// un literal no fallaría al compilar.
const PHASE = {
  GUESS: "guess",
  SHOW: "show",
} as const;

export interface ColorCorrectoConfig {
  score: Record<string, number>;
  playMode: "endless" | "rounds";
  roundLimit: number;
  // 0 = sin límite — the guess phase then only advances once everyone's submitted.
  guessSeconds: number;
  // El anfitrión cortó la partida (modo libre): no se juegan más rondas hasta
  // "Nueva partida", que la vuelve a abrir.
  ended?: boolean;
  [key: string]: unknown;
}

export interface ColorCorrectoRound {
  target: string;
  // Missing in rounds restored from a snapshot taken before the intro
  // existed — read as "no intro".
  introEndsAt?: number;
  showEndsAt: number;
  guessEndsAt: number | null;
  guesses: Record<string, string>;
  // Lo último que cada uno dejó en el selector sin confirmar: si se acaba el
  // tiempo (o el anfitrión cierra la ronda) cuenta como su intento.
  drafts?: Record<string, string>;
  scores: Record<string, number> | null;
  // Quiénes votaron pasar a la siguiente ronda desde el resultado.
  nextVotes?: string[];
}

function cfg(room: Room): ColorCorrectoConfig {
  return room.config as ColorCorrectoConfig;
}

function round(room: Room): ColorCorrectoRound {
  return room.round as ColorCorrectoRound;
}

const MIN_PLAYERS = 2;

function createConfig(): ColorCorrectoConfig {
  return { score: {}, playMode: "endless", roundLimit: 5, guessSeconds: 0 };
}

function startRound(room: Room): { success?: true; error?: string } {
  if (room.players.length < MIN_PLAYERS) return { error: ENGINE_ERRORS.notEnoughPlayers(MIN_PLAYERS) };
  const c = cfg(room);
  if (c.ended || (c.playMode === "rounds" && room.roundHistory.length >= c.roundLimit)) {
    return { error: ENGINE_ERRORS.allRoundsPlayed };
  }
  const introEndsAt = Date.now() + INTRO_MS;
  room.round = {
    target: randomTargetColor(),
    introEndsAt,
    showEndsAt: introEndsAt + SHOW_SECONDS * 1000,
    guessEndsAt: null,
    guesses: {},
    drafts: {},
    scores: null,
  } satisfies ColorCorrectoRound;
  room.phase = PHASE.SHOW;
  return { success: true };
}

// Shared by the "show" timer running out (forceReadyAndAdvance) and
// maybeAdvance's own wall-clock check — starts the guess phase's own
// countdown (if the room's configured with one) so both entry points can't
// drift into computing a different guessEndsAt for the same round.
function startGuessPhase(room: Room): void {
  const c = cfg(room);
  round(room).guessEndsAt = c.guessSeconds > 0 ? Date.now() + c.guessSeconds * 1000 : null;
  room.phase = PHASE.GUESS;
}

function finishRound(room: Room): void {
  const r = round(room);
  Object.entries(r.drafts ?? {}).forEach(([pid, draft]) => {
    if (r.guesses[pid] == null && room.players.some(p => p.id === pid)) r.guesses[pid] = draft;
  });
  r.drafts = {};
  const scores: Record<string, number> = {};
  Object.entries(r.guesses).forEach(([pid, guess]) => {
    scores[pid] = scoreGuess(r.target, guess);
  });
  Object.entries(scores).forEach(([pid, pts]) => {
    cfg(room).score[pid] = (cfg(room).score[pid] || 0) + pts;
  });
  r.scores = scores;
  room.phase = ROOM_PHASE.RESULT;
  room.roundHistory.push({ target: r.target, guesses: r.guesses, scores });
}

// La siguiente ronda arranca cuando la vota la mitad de los conectados
// (redondeando para arriba): nadie queda esperando a uno que se colgó, y
// tampoco la dispara uno solo en una mesa grande.
function nextVotesNeeded(room: Room): number {
  return Math.max(1, Math.ceil(room.players.filter(p => p.online).length / 2));
}

function countNextVotes(room: Room): number {
  const votes = round(room).nextVotes ?? [];
  return room.players.filter(p => p.online && votes.includes(p.id)).length;
}

function voteNextRound(room: Room, playerId: string): { handled: boolean; rerolled?: boolean; unchanged?: boolean } {
  if (!room.round || room.phase !== ROOM_PHASE.RESULT) return { handled: false };
  if (!room.players.some(p => p.id === playerId)) return { handled: false };
  const r = round(room);
  const votes = r.nextVotes ?? [];
  const isNew = !votes.includes(playerId);
  if (isNew) r.nextVotes = [...votes, playerId];
  // Se vuelve a contar aunque el voto ya estuviera: si alguien se fue, el
  // mismo toque puede alcanzar el mínimo nuevo.
  if (countNextVotes(room) < nextVotesNeeded(room)) return isNew ? { handled: true } : { handled: true, unchanged: true };
  // startRound rechaza si la partida ya terminó (límite o end_match).
  if (startRound(room).error) return { handled: false };
  return { handled: true, rerolled: true };
}

function maybeAdvance(room: Room): void {
  if (!room?.round) return;
  const r = round(room);
  if (room.phase === PHASE.SHOW) {
    if (Date.now() >= r.showEndsAt) startGuessPhase(room);
    return;
  }
  if (room.phase !== PHASE.GUESS) return;
  const online = room.players.filter(p => p.online);
  if (online.length > 0 && online.every(p => r.guesses[p.id] != null)) finishRound(room);
}

function forceReadyAndAdvance(room: Room): void {
  if (room.phase === PHASE.SHOW) {
    startGuessPhase(room);
    return;
  }
  // The guess timer ran out — score whoever already submitted, same as the
  // host's manual force_finish_round escape hatch.
  if (room.phase === PHASE.GUESS) finishRound(room);
}

function getPhaseTimerEnd(room: Room): number | null {
  if (!room.round) return null;
  if (room.phase === PHASE.SHOW) return round(room).showEndsAt;
  if (room.phase === PHASE.GUESS) return round(room).guessEndsAt;
  return null;
}

function resetProgress(room: Room): void {
  cfg(room).score = {};
  cfg(room).ended = false;
  room.roundHistory.length = 0;
}

function newGame(room: Room, playerId: string): { handled: boolean } {
  if (playerId !== room.hostId) return { handled: false };
  resetProgress(room);
  room.round = null;
  room.phase = ROOM_PHASE.LOBBY;
  room.players.forEach(p => {
    p.ready = false;
  });
  return { handled: true };
}

function handleAction(
  room: Room,
  playerId: string,
  action: string,
  payload: Record<string, unknown>,
): { handled: boolean; rerolled?: boolean; unchanged?: boolean } {
  switch (action) {
    case "new_game":
      return newGame(room, playerId);

    case "submit_guess": {
      if (!room.round || room.phase !== PHASE.GUESS) return { handled: false };
      // Locked in once submitted, same reasoning as Sintonía's submit_guess —
      // a reconnect mid-round shouldn't let someone resend after seeing others' colors.
      if (round(room).guesses[playerId] != null) return { handled: false };
      const value = payload?.value;
      if (typeof value !== "string" || !HEX_RE.test(value)) return { handled: false };
      round(room).guesses[playerId] = value;
      maybeAdvance(room);
      return { handled: true };
    }

    // Sin confirmar: se guarda aparte y solo cuenta si la ronda se cierra
    // antes de que lo confirme (ver finishRound).
    case "draft_guess": {
      if (!room.round || room.phase !== PHASE.GUESS) return { handled: false };
      if (round(room).guesses[playerId] != null) return { handled: false };
      const value = payload?.value;
      if (typeof value !== "string" || !HEX_RE.test(value)) return { handled: false };
      round(room).drafts = { ...(round(room).drafts ?? {}), [playerId]: value };
      return { handled: true, unchanged: true };
    }

    // Host-only escape hatch mirroring Sintonía's force_finish_round: scores
    // whoever already guessed instead of waiting forever on stragglers who
    // went offline mid-round.
    case "force_finish_round": {
      if (playerId !== room.hostId) return { handled: false };
      if (!room.round || room.phase !== PHASE.GUESS) return { handled: false };
      finishRound(room);
      return { handled: true };
    }

    case "vote_next_round":
      return voteNextRound(room, playerId);

    // Sin límite de rondas la partida no termina sola: el anfitrión la cierra
    // desde un resultado y todos pasan al final, desde donde sale "Nueva partida".
    case "end_match": {
      if (playerId !== room.hostId) return { handled: false };
      if (room.phase !== ROOM_PHASE.RESULT || cfg(room).ended) return { handled: false };
      cfg(room).ended = true;
      return { handled: true };
    }

    default:
      return { handled: false };
  }
}

function getPublicRoundView(room: Room): ColorCorrectoRoundView | null {
  const c = cfg(room);
  const gameProgress = { playMode: c.playMode, roundLimit: c.roundLimit, roundsPlayed: room.roundHistory.length, ended: c.ended === true };
  if (!room.round) return { ...gameProgress };
  const r = round(room);
  const onlineIds = room.players.filter(p => p.online).map(p => p.id);
  return {
    // Only who already confirmed, never what they picked: during "guess" the
    // colors themselves stay private until the reveal.
    submittedIds: room.phase === PHASE.GUESS ? Object.keys(r.guesses) : [],
    target: room.phase === PHASE.SHOW || room.phase === ROOM_PHASE.RESULT ? r.target : null,
    introEndsAt: room.phase === PHASE.SHOW ? (r.introEndsAt ?? null) : null,
    showEndsAt: room.phase === PHASE.SHOW ? r.showEndsAt : null,
    guessEndsAt: room.phase === PHASE.GUESS ? r.guessEndsAt : null,
    submittedCount: onlineIds.filter(id => r.guesses[id] != null).length,
    guessersOnline: onlineIds.length,
    guesses: room.phase === ROOM_PHASE.RESULT ? r.guesses : null,
    nextVotes: room.phase === ROOM_PHASE.RESULT ? (r.nextVotes ?? []) : [],
    nextVotesNeeded: nextVotesNeeded(room),
    scores: room.phase === ROOM_PHASE.RESULT ? r.scores : null,
    ...gameProgress,
  };
}

function getPrivateView(room: Room, playerId: string): Record<string, unknown> | null {
  if (!room.round) return null;
  const r = round(room);
  return { myGuess: r.guesses[playerId] ?? null } satisfies ColorCorrectoPrivateRole;
}

function getRevealMessage(room: Room): ({ type: string } & Record<string, unknown>) | null {
  if (!room.round) return null;
  return { type: "word_reveal", target: round(room).target } satisfies { type: string } & ColorCorrectoReveal;
}

const engine: GameEngine = {
  id: "color-correcto",
  minPlayers: MIN_PLAYERS,
  createConfig,
  startRound,
  maybeAdvance,
  handleAction,
  getPublicRoundView,
  getPrivateView,
  getPhaseTimerEnd,
  forceReadyAndAdvance,
  getRevealMessage,
  resetProgress,
};

module.exports = engine;
