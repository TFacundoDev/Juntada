// Shared shapes for the online round view's phase components (see
// components/) — one definition instead of every phase file redeclaring
// its own copy.

export interface TutifrutiCategory {
  id: string;
  label: string;
  icon?: string;
}

// Same shape the backend stores per answer — defined once in the scoring package.
export type { AnswerBreakdown as TutifrutiAnswerBreakdown } from "@juntada/tutifruti-scoring";
import type { AnswerBreakdown as TutifrutiAnswerBreakdown } from "@juntada/tutifruti-scoring";

// Mirrors apps/server/src/games/tutifruti/engine.ts's getPublicRoundView — fields
// accumulate as the round moves through phases (setup adds the base fields,
// writing adds doneCount/bastaBy, review/result add answers/marks/etc.), so
// most of the phase-specific fields stay optional here.
/** Ronda extra entre quienes empatan el primer puesto (ver apps/server/src/games/tutifruti/engine.ts). */
export interface TutifrutiTiebreak {
  /** Quiénes desempatan; el resto de la sala solo mira. */
  playerIds: string[];
  /** 1 la primera vez; 2 si volvieron a empatar, etc. */
  attempt: number;
  /** Con la ronda ya puntuada: quienes sacaron más puntos (más de uno = siguen empatados). */
  winnerIds?: string[];
}

export interface TutifrutiRoundState {
  letter: string;
  rerollsUsed: number;
  categories: TutifrutiCategory[];
  endMode: "timer" | "basta";
  timerEnd: number | null;
  isFinalRound: boolean;
  roundNumber: number;
  totalRounds: number;
  doneCount?: number;
  bastaBy?: string | null;
  /** Writing only: how many categories each participant has text in (never the words). */
  progressByPlayer?: Record<string, number>;
  answers?: Record<string, Record<string, string>>;
  marks?: Record<string, Record<string, Record<string, boolean>>>;
  reviewConfirmed?: Record<string, boolean>;
  reviewEnd?: number | null;
  pointsByPlayer?: Record<string, number> | null;
  breakdown?: Record<string, Record<string, TutifrutiAnswerBreakdown>> | null;
  showFinalStandings?: boolean;
  /** Quiénes ya pidieron ver los resultados finales (última ronda). */
  finalVotes?: Record<string, boolean>;
  /** Solo en una ronda de desempate. */
  tiebreak?: TutifrutiTiebreak | null;
}

export interface TutifrutiPrivateRole {
  myAnswers: Record<string, string>;
}
