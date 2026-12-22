// ─── Tutifrutti Game Engine ──────────────────────────────────────────────────
// Implements the game-engine contract described in src/games/registry.js.
// Stop/Basta: a letter is drawn, everyone fills a shared list of categories
// with a word starting with that letter, then the group marks each answer
// valid/invalid before points are tallied.
//
// Phases: setup (letter drawn, host can reroll) -> writing (everyone fills
// categories, ends by timer or "basta") -> review (mark valid/invalid) ->
// result (points for the round + running standings).
//
// Tiebreak: if the final round leaves two or more players tied for 1st,
// everyone voting "Ver resultados finales" starts an extra round played only
// by the tied players (the rest just watch) — see startTiebreakRound. It
// doesn't touch the running score or roundHistory, it only decides who ranks
// first, and repeats among whoever ties again until there's a single winner.

import { ROOM_PHASE, TUTIFRUTI_MAX_ANSWER_LENGTH, type Room } from "@juntada/shared-types";
import { ENGINE_ERRORS, type GameEngine } from "../engineTypes";
import type { AnswerBreakdown } from "@juntada/tutifruti-scoring";

// Fases propias de este juego (las genéricas — lobby, round, result — vienen de
// ROOM_PHASE): `phase` es `string` suelto en shared-types, así que un typo en
// un literal no fallaría al compilar.
const PHASE = {
  REVIEW: "review",
  SETUP: "setup",
  WRITING: "writing",
} as const;

interface Category {
  id: string;
  label: string;
  icon?: string;
}

const { DEFAULT_CATEGORIES, LETTERS, COMMON_LETTERS } = require("@juntada/tutifruti-data") as {
  DEFAULT_CATEGORIES: Category[];
  LETTERS: string[];
  COMMON_LETTERS: string[];
};
const { scoreCategory } = require("@juntada/tutifruti-scoring") as typeof import("@juntada/tutifruti-scoring");
const { shuffle } = require("@juntada/core-utils") as { shuffle: <T>(arr: readonly T[]) => T[] };

const MIN_PLAYERS = 2;

// The writing phase has always had a timer (or "basta"), but review had
// none at all — one player alt-tabbing, forgetting, or dropping without
// their client ever flipping `online: false` left everyone else stuck
// waiting on a confirm that might never come. Fixed rather than
// host-configurable — reviewing every category for every player can take a
// while with a full table, so this leans generous rather than rushing it.
const REVIEW_TIME_MS = 180 * 1000;

// The round can end while a player is mid-keystroke: writing debounces each
// category 400ms before actually sending it (see WritingPhase.tsx), and the
// round can end at any moment neither of them controls — someone else calls
// "¡Basta!", or the timer just runs out. The frontend already flushes
// whatever's still pending the instant it notices the round ended (its
// WritingPhase unmount effect), but without this grace window the backend
// rejected that flush outright because `room.phase` had already moved to
// "review" — silently dropping the very last word someone typed. Short
// enough that nobody's meaningfully still typing once it closes, long
// enough to cover the debounce delay plus a normal round-trip.
const WRITING_GRACE_MS = 1500;

interface TutifrutiConfig {
  score: Record<string, number>;
  rounds: number;
  endMode: "timer" | "basta";
  roundTime: number;
  activeCategories: Record<string, boolean>;
  customCategories: Category[];
  enabledLetters: Record<string, boolean>;
  // Modo rápido: en vez de elegir categorías a mano, cada ronda sortea
  // `randomCategoryCount` categorías de entre todas las disponibles (ver
  // pickRoundCategories). No pisa `activeCategories` — el host puede
  // volver a "elegir a mano" sin perder lo que ya había tildado.
  randomCategoryMode: boolean;
  randomCategoryCount: number;
  // Revela el autor de cada palabra durante la revisión — apagado por
  // defecto porque la anonimidad (ver comentario en ReviewPhase.tsx del
  // frontend) es el comportamiento original; esto es un opt-in del host.
  showAuthor: boolean;
  [key: string]: unknown;
}

// Extra round that breaks a tie for 1st place (see startTiebreakRound).
interface TiebreakState {
  // Who plays it — the same list as the round's participantIds.
  playerIds: string[];
  // 1 for the first tiebreak round, 2 if the tied players tied again, etc.
  attempt: number;
  // Set once the round is scored: whoever got the most points in it. More
  // than one means they tied again and another tiebreak round follows.
  winnerIds?: string[];
}

interface TutifrutiRound {
  letter: string;
  rerollsUsed: number;
  categories: Category[];
  endMode: "timer" | "basta";
  timerEnd: number | null;
  reviewEnd: number | null;
  // Set the instant the round leaves "writing" (see enterReview) — submit_
  // answers stays accepted until this passes, even though room.phase is
  // already "review". See WRITING_GRACE_MS.
  writingGraceEnd: number | null;
  bastaBy: string | null;
  answers: Record<string, Record<string, string>>;
  marks: Record<string, Record<string, Record<string, boolean>>>;
  pointsByPlayer: Record<string, number> | null;
  breakdown: Record<string, Record<string, AnswerBreakdown>> | null;
  reviewConfirmed?: Record<string, boolean>;
  showFinalStandings?: boolean;
  // Who already asked for the final standings (last round's result screen).
  finalVotes?: Record<string, boolean>;
  // Who was actually in the room when this round started — scoring and
  // duplicate detection stay pinned to this list for the whole round, not
  // the live room.players, so a player leaving mid-round can't quietly drop
  // their word out of the duplicate count and inflate someone else's score.
  participantIds: string[];
  tiebreak?: TiebreakState;
}

// How many of this round's categories the player already has text in.
function filledCount(r: TutifrutiRound, playerId: string): number {
  const answers = r.answers[playerId] || {};
  return r.categories.filter(c => (answers[c.id] || "").trim()).length;
}

function cfg(room: Room): TutifrutiConfig {
  return room.config as TutifrutiConfig;
}

function round(room: Room): TutifrutiRound {
  return room.round as TutifrutiRound;
}

function createConfig(): TutifrutiConfig {
  return {
    score: {},
    rounds: 5,
    endMode: "basta", // "timer" | "basta"
    roundTime: 90, // seconds, used when endMode === "timer"
    activeCategories: DEFAULT_CATEGORIES.reduce((a, c) => ({ ...a, [c.id]: false }), {} as Record<string, boolean>),
    customCategories: [], // [{ id, label }]
    enabledLetters: LETTERS.reduce((a, l) => ({ ...a, [l]: COMMON_LETTERS.includes(l) }), {} as Record<string, boolean>),
    randomCategoryMode: false,
    randomCategoryCount: 6,
    showAuthor: false,
  };
}

// A malformed update_config shouldn't be able to crash the server — anything
// that doesn't look like real config data is ignored.
function activeCategories(room: Room): Category[] {
  const enabled = cfg(room).activeCategories;
  const defaults = DEFAULT_CATEGORIES.filter(c => enabled && typeof enabled === "object" && enabled[c.id]);
  const custom = Array.isArray(cfg(room).customCategories) ? cfg(room).customCategories : [];
  return [...defaults, ...custom.filter(c => c && c.id && c.label)];
}

// Categorías realmente usadas para la próxima ronda — en modo aleatorio
// (randomCategoryMode) ignora los toggles manuales y sortea
// randomCategoryCount categorías de entre TODAS las disponibles (default +
// custom), en vez de la selección a mano de activeCategories.
//
// Las custom van garantizadas primero (hasta llenar el cupo) y el resto se
// completa con default — un sorteo parejo sobre TODO el pool (100+ default
// vs. unas pocas custom) casi nunca tocaba una custom con el count chico por
// defecto (6), así que agregarlas se sentía como si no hicieran nada. El
// usuario las agrega a propósito para que entren a jugar, no para que
// compitan en igualdad de probabilidad contra un pool cien veces más grande.
function pickRoundCategories(room: Room): Category[] {
  if (!cfg(room).randomCategoryMode) return activeCategories(room);
  const custom = Array.isArray(cfg(room).customCategories) ? cfg(room).customCategories.filter(c => c && c.id && c.label) : [];
  const pool = [...DEFAULT_CATEGORIES, ...custom];
  if (pool.length === 0) return [];
  const count = Math.max(1, Math.min(Number(cfg(room).randomCategoryCount) || pool.length, pool.length));
  const guaranteedCustom = shuffle(custom).slice(0, count);
  const filler = shuffle(DEFAULT_CATEGORIES).slice(0, count - guaranteedCustom.length);
  return shuffle([...guaranteedCustom, ...filler]);
}

// Same "malformed config can't crash the server" guard as activeCategories.
function activeLetters(room: Room): string[] {
  const enabled = cfg(room).enabledLetters;
  if (!enabled || typeof enabled !== "object") return [];
  return LETTERS.filter(l => enabled[l]);
}

// `exclude` keeps a reroll from landing back on the exact letter already on
// screen — without it, "🔀 Cambiar letra" could silently pick the same
// letter again and increment rerollsUsed with nothing actually changing.
// Restricted to the host's enabled letters (see activeLetters) — startRound
// already refuses to begin with none active, so `pool` is never empty here.
function pickLetter(room: Room, exclude?: string): string {
  const pool = activeLetters(room);
  const used = (room.usedWords.letters as string[] | undefined) || [];
  let available = pool.filter(l => !used.includes(l) && l !== exclude);
  if (available.length === 0) {
    available = pool.filter(l => l !== exclude);
    if (available.length === 0) available = pool;
    room.usedWords.letters = [];
  }
  return available[Math.floor(Math.random() * available.length)];
}

function createRound(room: Room, cats: Category[], participantIds: string[], tiebreak?: TiebreakState): TutifrutiRound {
  return {
    letter: pickLetter(room),
    rerollsUsed: 0,
    categories: cats,
    endMode: cfg(room).endMode === "basta" ? "basta" : "timer",
    timerEnd: null,
    reviewEnd: null,
    writingGraceEnd: null,
    bastaBy: null,
    answers: {},
    marks: {},
    pointsByPlayer: null,
    breakdown: null,
    participantIds,
    ...(tiebreak ? { tiebreak } : {}),
  };
}

function startRound(room: Room): { success?: true; error?: string } {
  if (room.players.length < MIN_PLAYERS) return { error: ENGINE_ERRORS.notEnoughPlayers(MIN_PLAYERS) };
  if (room.roundHistory.length >= cfg(room).rounds) {
    return { error: ENGINE_ERRORS.allRoundsPlayed };
  }
  const cats = pickRoundCategories(room);
  if (cats.length === 0) return { error: ENGINE_ERRORS.noActiveCategories };
  if (activeLetters(room).length === 0) return { error: "No hay letras activas" };

  room.round = createRound(
    room,
    cats,
    room.players.map(p => p.id),
  );
  room.phase = PHASE.SETUP;
  room.players.forEach(p => {
    p.ready = false;
  });
  return { success: true };
}

function enterReview(room: Room): void {
  room.phase = PHASE.REVIEW;
  const r = round(room);
  r.writingGraceEnd = Date.now() + WRITING_GRACE_MS;
  r.marks = {};
  r.reviewConfirmed = {};
  r.reviewEnd = Date.now() + REVIEW_TIME_MS;
  room.players.forEach(p => {
    r.marks[p.id] = {};
  });
}

// Who plays the current round: everyone, except in a tiebreak round where only
// the tied players do and the rest are spectators.
function isParticipant(room: Room, playerId: string): boolean {
  const r = round(room);
  return !r.tiebreak || r.participantIds.includes(playerId);
}

// Online players whose input the current phase is waiting on.
function activePlayers(room: Room) {
  return room.players.filter(p => p.online && isParticipant(room, p.id));
}

// The host draws and confirms the letter. In a tiebreak the host isn't
// playing, so the tied players can do it too (the host keeps the control
// too, in case the tied players drop).
function canControlLetter(room: Room, playerId: string): boolean {
  if (playerId === room.hostId) return true;
  const r = round(room);
  return !!r.tiebreak && !r.participantIds.includes(room.hostId) && r.participantIds.includes(playerId);
}

// Who's tied for 1st once the last round is scored: the players with the
// highest running score, or — after a tiebreak round — whoever tied again in
// it. Only players still in the room count (someone who left can't play).
function tiedLeaders(room: Room): string[] {
  const r = round(room);
  const present = new Set(room.players.map(p => p.id));
  if (r.tiebreak) return (r.tiebreak.winnerIds ?? []).filter(id => present.has(id));
  const score = cfg(room).score;
  const ids = r.participantIds.filter(id => present.has(id));
  const best = Math.max(...ids.map(id => score[id] || 0));
  return ids.filter(id => (score[id] || 0) === best);
}

// Replaces the finished round with an extra one for `playerIds` only. Returns
// false when it can't be set up (no active categories/letters left), so the
// caller falls back to showing the final standings as they are.
function startTiebreakRound(room: Room, playerIds: string[]): boolean {
  const cats = pickRoundCategories(room);
  if (cats.length === 0 || activeLetters(room).length === 0) return false;
  const attempt = (round(room).tiebreak?.attempt ?? 0) + 1;
  room.round = createRound(room, cats, playerIds, { playerIds, attempt });
  room.phase = PHASE.SETUP;
  room.players.forEach(p => {
    p.ready = false;
  });
  return true;
}

function finishRound(room: Room): void {
  const r = round(room);
  // Pinned to whoever was actually here when the round started — not the
  // live room.players — so a player leaving between writing and review
  // can't drop their word out of the duplicate count and inflate whoever
  // else wrote the same thing.
  const participantIds = r.participantIds;
  const breakdown: Record<string, Record<string, AnswerBreakdown>> = {};
  const pointsByPlayer: Record<string, number> = {};

  participantIds.forEach(pid => {
    breakdown[pid] = {};
    pointsByPlayer[pid] = 0;
  });

  r.categories.forEach(cat => {
    const words: Record<string, string | undefined> = {};
    const marks: Record<string, Record<string, boolean> | undefined> = {};
    participantIds.forEach(pid => {
      words[pid] = (r.answers[pid] || {})[cat.id];
      marks[pid] = (r.marks[pid] || {})[cat.id];
    });
    const scored = scoreCategory({ participantIds, words, marks, letter: r.letter });
    participantIds.forEach(pid => {
      breakdown[pid][cat.id] = scored[pid];
      pointsByPlayer[pid] += scored[pid].points;
    });
  });

  // Still credited even if they've since left — cfg(room).score is keyed by
  // playerId and simply won't be shown to anyone no longer in room.players,
  // same as it already worked before this round ever needed a snapshot.
  r.pointsByPlayer = pointsByPlayer;
  r.breakdown = breakdown;
  room.phase = ROOM_PHASE.RESULT;
  if (r.tiebreak) {
    // A tiebreak round only decides who ranks first: the running score and
    // roundHistory stay exactly as the last regular round left them.
    const best = Math.max(...participantIds.map(pid => pointsByPlayer[pid]));
    r.tiebreak.winnerIds = participantIds.filter(pid => pointsByPlayer[pid] === best);
  } else {
    participantIds.forEach(pid => {
      cfg(room).score[pid] = (cfg(room).score[pid] || 0) + pointsByPlayer[pid];
    });
    room.roundHistory.push({
      letter: r.letter,
      categories: r.categories,
      pointsByPlayer,
      breakdown,
    });
  }
  room.usedWords.letters = [...((room.usedWords.letters as string[] | undefined) || []), r.letter];
}

// Writing normally ends via timer or "basta" — but with a long timer, once
// every online player has marked themselves done there's no reason to make
// everyone sit through the rest of the clock, so that also advances early.
// Review ends once every online player has confirmed the scores, not just
// the host — see the "confirm_review" action below.
function isFinalRound(room: Room): boolean {
  return room.roundHistory.length >= cfg(room).rounds;
}

function maybeAdvance(room: Room): void {
  if (!room?.round) return;
  const online = room.players.filter(p => p.online);
  if (online.length === 0) return;
  // Writing and review wait only on whoever's playing this round (all of the
  // table, or just the tied players in a tiebreak); final votes wait on all.
  const active = activePlayers(room);
  if (room.phase === PHASE.WRITING && active.length > 0 && active.every(p => p.ready)) {
    enterReview(room);
  } else if (room.phase === PHASE.REVIEW && active.length > 0 && active.every(p => round(room).reviewConfirmed?.[p.id])) {
    finishRound(room);
  } else if (room.phase === ROOM_PHASE.RESULT && isFinalRound(room) && online.every(p => round(room).finalVotes?.[p.id])) {
    // Everyone asked for the final standings: if 1st place is still tied,
    // play a tiebreak round first instead of revealing an arbitrary order.
    const tied = tiedLeaders(room);
    if (tied.length >= 2 && startTiebreakRound(room, tied)) return;
    round(room).showFinalStandings = true;
  }
}

function forceReadyAndAdvance(room: Room): void {
  if (room.phase === PHASE.WRITING) {
    enterReview(room);
  } else if (room.phase === PHASE.REVIEW) {
    // Review's own timer ran out — treat it as if every online player had
    // just confirmed, same as writing's timer treats a timeout as everyone
    // being ready. Whoever's genuinely still deciding loses that vote, but
    // the alternative is the round staying stuck forever on one straggler.
    const r = round(room);
    if (!r.reviewConfirmed) r.reviewConfirmed = {};
    room.players.forEach(p => {
      if (p.online) r.reviewConfirmed![p.id] = true;
    });
    finishRound(room);
  }
}

function resetProgress(room: Room): void {
  cfg(room).score = {};
  room.roundHistory.length = 0;
}

function getPhaseTimerEnd(room: Room): number | null {
  if (room.phase === PHASE.WRITING && round(room)?.endMode === "timer") return round(room).timerEnd;
  if (room.phase === PHASE.REVIEW) return round(room)?.reviewEnd ?? null;
  return null;
}

const SPECTATOR_BLOCKED_ACTIONS = new Set(["submit_answers", "call_basta", "player_ready", "mark_word", "confirm_review"]);

function handleAction(room: Room, playerId: string, action: string, payload: Record<string, unknown>): { handled: boolean } {
  if (!room.round) return { handled: false };
  const r = round(room);
  // In a tiebreak round the players who aren't tied only watch.
  if (r.tiebreak && SPECTATOR_BLOCKED_ACTIONS.has(action) && !r.participantIds.includes(playerId)) return { handled: false };

  switch (action) {
    // Once every configured round has been played, startRound refuses
    // forever (room.roundHistory never shrinks on its own — not even
    // "Volver al lobby" clears it) — this is the only way to actually start
    // a fresh match in the same room afterwards. Unlike sintonia's own
    // new_game (which restarts play immediately), this sends everyone back
    // to the lobby so the host can reconfigure (categories, rounds, etc.)
    // before the next match instead of reusing whatever was set last time.
    case "new_game": {
      if (playerId !== room.hostId) return { handled: false };
      resetProgress(room);
      room.round = null;
      room.phase = ROOM_PHASE.LOBBY;
      room.players.forEach(p => {
        p.ready = false;
      });
      return { handled: true };
    }

    case "confirm_letter": {
      if (room.phase !== PHASE.SETUP) return { handled: false };
      if (!canControlLetter(room, playerId)) return { handled: false };
      if (payload?.reroll) {
        r.letter = pickLetter(room, r.letter);
        r.rerollsUsed += 1;
        return { handled: true };
      }
      room.phase = PHASE.WRITING;
      r.timerEnd = r.endMode === "timer" ? Date.now() + cfg(room).roundTime * 1000 : null;
      return { handled: true };
    }

    case "submit_answers": {
      // Still accepted a moment into "review" — see WRITING_GRACE_MS — so
      // the flush a client fires the instant it notices the round ended
      // (someone else called "¡Basta!", or the timer ran out) isn't
      // rejected just because room.phase already flipped by the time it
      // arrives. Closed for good once the grace window passes.
      const inWritingGrace = room.phase === PHASE.REVIEW && !!r.writingGraceEnd && Date.now() < r.writingGraceEnd;
      if (room.phase !== PHASE.WRITING && !inWritingGrace) return { handled: false };
      // Marking "Ya terminé" (player_ready) locks in whatever's already
      // there — accepting further edits after that would let a client keep
      // typing behind the "esperando a los demás" message everyone else
      // sees, effectively getting extra time nobody agreed to.
      if (room.players.find(p => p.id === playerId)?.ready) return { handled: false };
      const answers = payload?.answers as Record<string, unknown> | undefined;
      if (!answers || typeof answers !== "object") return { handled: false };
      const validIds = new Set(r.categories.map(c => c.id));
      const current = r.answers[playerId] || {};
      const next = { ...current };
      Object.entries(answers).forEach(([catId, word]) => {
        if (validIds.has(catId) && typeof word === "string") next[catId] = word.slice(0, TUTIFRUTI_MAX_ANSWER_LENGTH);
      });
      r.answers[playerId] = next;
      return { handled: true };
    }

    case "call_basta": {
      if (room.phase !== PHASE.WRITING || r.endMode !== "basta") return { handled: false };
      // ¡Basta! only with every category filled — checked here too, not just
      // in the client, or a modified client could end the round for everyone
      // with blanks. The flushPending the client sends right before this
      // arrives first on the same socket, so its last words already count.
      if (filledCount(r, playerId) < r.categories.length) return { handled: false };
      r.bastaBy = playerId;
      enterReview(room);
      return { handled: true };
    }

    // Lets each player flag "I'm done" during a timed round — once every
    // online player has, there's no reason to keep waiting out the clock.
    case "player_ready": {
      if (room.phase !== PHASE.WRITING) return { handled: false };
      const p = room.players.find(p => p.id === playerId);
      if (p) p.ready = true;
      maybeAdvance(room);
      return { handled: true };
    }

    case "mark_word": {
      if (room.phase !== PHASE.REVIEW) return { handled: false };
      // Locked once this voter has confirmed their scores — otherwise a
      // vote cast after confirming could shift the tally out from under
      // players who already confirmed based on the marks they saw at the
      // time, even though "Confirmaste los puntajes" implies finality.
      if (r.reviewConfirmed?.[playerId]) return { handled: false };
      const targetPlayerId = payload?.targetPlayerId as string;
      const categoryId = payload?.categoryId as string;
      // null withdraws this voter's own vote (tapping the chosen ✓/✗ again).
      const valid = payload?.valid;
      if (typeof valid !== "boolean" && valid !== null) return { handled: false };
      if (!r.categories.some(c => c.id === categoryId)) return { handled: false };
      // Checked against this round's participant snapshot, not the live
      // roster — a player who's since left the room can still have their
      // word voted on by whoever's left, instead of it being stuck unmarked.
      if (!r.participantIds.includes(targetPlayerId)) return { handled: false };
      if (!(r.answers[targetPlayerId] || {})[categoryId]) return { handled: false };
      if (!r.marks[targetPlayerId]) r.marks[targetPlayerId] = {};
      if (!r.marks[targetPlayerId][categoryId]) r.marks[targetPlayerId][categoryId] = {};
      if (valid === null) delete r.marks[targetPlayerId][categoryId][playerId];
      else r.marks[targetPlayerId][categoryId][playerId] = valid;
      return { handled: true };
    }

    // Every online player has to confirm before the round's scores are
    // tallied — not just the host — so nobody's marks get cut off early.
    case "confirm_review": {
      if (room.phase !== PHASE.REVIEW) return { handled: false };
      if (!r.reviewConfirmed) r.reviewConfirmed = {};
      r.reviewConfirmed[playerId] = true;
      maybeAdvance(room);
      return { handled: true };
    }

    // Like Rayado's "Ver podio": every player has to ask for the final
    // standings, and they open once every online player did (maybeAdvance).
    case "show_final_standings": {
      if (room.phase !== ROOM_PHASE.RESULT || !isFinalRound(room)) return { handled: false };
      if (!room.players.some(p => p.id === playerId)) return { handled: false };
      if (!r.finalVotes) r.finalVotes = {};
      r.finalVotes[playerId] = true;
      maybeAdvance(room);
      return { handled: true };
    }

    default:
      return { handled: false };
  }
}

function getPublicRoundView(room: Room): Record<string, unknown> | null {
  if (!room.round) return null;
  const r = round(room);
  const isFinalRound = room.roundHistory.length >= cfg(room).rounds;
  // In every phase but "result" the current round hasn't been pushed to
  // roundHistory yet, so its number is one past what's already completed.
  // A tiebreak round isn't in roundHistory: numbered after the configured
  // rounds instead, so every tiebreak attempt still gets its own number.
  const roundNumber = r.tiebreak
    ? cfg(room).rounds + r.tiebreak.attempt
    : room.phase === ROOM_PHASE.RESULT
      ? room.roundHistory.length
      : room.roundHistory.length + 1;
  const base = {
    letter: r.letter,
    rerollsUsed: r.rerollsUsed,
    categories: r.categories,
    endMode: r.endMode,
    timerEnd: r.timerEnd,
    isFinalRound,
    roundNumber,
    totalRounds: cfg(room).rounds,
    tiebreak: r.tiebreak ?? null,
  };
  if (room.phase === PHASE.SETUP) return base;
  if (room.phase === PHASE.WRITING) {
    // Only counts, never words: nothing anyone typed may leave the server
    // before review. Computed on the fly, so no snapshot backfill is needed.
    const progressByPlayer: Record<string, number> = {};
    r.participantIds.forEach(pid => {
      progressByPlayer[pid] = filledCount(r, pid);
    });
    return {
      ...base,
      doneCount: Object.keys(r.answers).length,
      bastaBy: r.bastaBy,
      progressByPlayer,
    };
  }
  if (room.phase === PHASE.REVIEW || room.phase === ROOM_PHASE.RESULT) {
    return {
      ...base,
      // Who ended the writing (if anyone called ¡Basta!) — the clients' end-of-
      // writing slam names them, and it only shows once review has started.
      bastaBy: r.bastaBy,
      answers: r.answers,
      marks: r.marks,
      reviewConfirmed: r.reviewConfirmed,
      reviewEnd: r.reviewEnd,
      pointsByPlayer: r.pointsByPlayer,
      breakdown: r.breakdown,
      showFinalStandings: Boolean(r.showFinalStandings),
      finalVotes: r.finalVotes ?? {},
    };
  }
  return base;
}

function getPrivateView(room: Room, playerId: string): Record<string, unknown> | null {
  if (!room.round || room.phase !== PHASE.WRITING) return null;
  return { myAnswers: round(room).answers[playerId] || {} };
}

const engine: GameEngine = {
  id: "tutifruti",
  minPlayers: MIN_PLAYERS,
  createConfig,
  startRound,
  maybeAdvance,
  forceReadyAndAdvance,
  handleAction,
  getPublicRoundView,
  getPrivateView,
  getPhaseTimerEnd,
  resetProgress,
};

module.exports = engine;
