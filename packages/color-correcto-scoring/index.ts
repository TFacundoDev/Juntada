// Color math shared between the backend engine (decides real scores), the
// frontend's local pass-and-play mode (mirrors the same scoring offline),
// and the online RoundView — a single source so target generation, hue/sat/
// light → hex conversion, and the score formula can never drift apart
// between the three.

import { hexToRgb, hslToHex } from "./color";

export { HEX_RE, INK_DARK, INK_LIGHT, hexToHsl, hexToRgb, hslToHex, inkOn, type Hsl } from "./color";
export { colorName } from "./names";

// How long the target color stays visible before it's hidden and guessing
// starts — shared by the backend engine (drives showEndsAt) and both
// frontend modes (drives their own Timer/setTimeout), so all three can never
// silently drift to different durations.
export const SHOW_SECONDS = 5;

// The "Ronda N" intro that plays before the target appears. The backend
// pushes showEndsAt back by this much so the intro never eats into the time
// the color is on screen, and everyone sees it in sync (introEndsAt).
export const INTRO_MS = 1400;

// Keeps targets away from near-black/near-white, which are trivial to guess.
export function randomTargetColor(): string {
  const h = Math.floor(Math.random() * 360);
  const s = 55 + Math.random() * 35;
  const l = 35 + Math.random() * 30;
  return hslToHex(h, s, l);
}

// "redmean" weighted Euclidean distance — a cheap, well-known approximation
// of perceptual color difference (see https://www.compuphase.com/cmetric.htm).
// Plain unweighted RGB distance treats a red/blue mismatch and a red/green
// mismatch as equally "far", but the eye doesn't: green differences read as
// much more obvious than blue ones. Weighting each channel by how much red
// is in the pair (via rmean) corrects for that, so two colors that are
// actually hard to tell apart score closer together than raw Euclidean
// distance would give them credit for.
function redmeanDistance(a: [number, number, number], b: [number, number, number]): number {
  const [r1, g1, b1] = a;
  const [r2, g2, b2] = b;
  const rmean = (r1 + r2) / 2;
  const dr = r1 - r2;
  const dg = g1 - g2;
  const db = b1 - b2;
  return Math.sqrt((2 + rmean / 256) * dr ** 2 + 4 * dg ** 2 + (2 + (255 - rmean) / 256) * db ** 2);
}

// Black vs. white is the worst case for this weighting (see redmeanDistance):
// maximizing any channel's diff forces rmean toward the middle, which is
// exactly what happens at the two extremes of the RGB cube.
const MAX_DISTANCE = redmeanDistance([0, 0, 0], [255, 255, 255]);

// Punishes distance quadratically instead of linearly — a straight 1:1
// falloff was too forgiving on clearly-wrong guesses: complementary hues
// like red vs. green or blue vs. yellow (very different colors, but neither
// one anywhere near black/white, the normalization's actual worst case)
// were still landing 4-6/10. Squaring the normalized distance keeps near-
// exact guesses close to a perfect score while making "recognizably the
// wrong color" cost much more, the same shape a squared-error metric has
// everywhere else it's used to grade closeness.
const SCORE_EXPONENT = 2;

// 10.00 = exact match, 0.00 = as far as two colors can be (black vs. white).
// Two decimals so "9.84 vs 9.85" is a meaningful difference instead of
// everything rounding to whole points — dialed.gg-style precision, just on
// a friendlier 0-10 "grade" scale rather than 0-100.
export function scoreGuess(target: string, guess: string): number {
  const distance = redmeanDistance(hexToRgb(target), hexToRgb(guess));
  const closeness = 1 - distance / MAX_DISTANCE;
  const score = 10 * Math.pow(Math.max(0, closeness), SCORE_EXPONENT);
  return Math.round(score * 100) / 100;
}

// ─── Online wire types ───────────────────────────────────────────────────
// The exact shape apps/server/src/games/color-correcto/engine.ts's
// getPublicRoundView/getPrivateView/getRevealMessage return, and what
// apps/web/.../color-correcto/RoundView.tsx reads room.round/myRole/
// wordReveal as — one shared definition instead of two hand-mirrored copies
// that could silently drift apart on a field rename.
export interface ColorCorrectoRoundView {
  target?: string | null;
  /** While "show" is still in its round intro; the target appears after it. */
  introEndsAt?: number | null;
  showEndsAt?: number | null;
  guessEndsAt?: number | null;
  submittedCount?: number;
  /** Ids of the players who already confirmed in "guess" — never their colors. */
  submittedIds?: string[];
  guessersOnline?: number;
  guesses?: Record<string, string> | null;
  scores?: Record<string, number> | null;
  playMode?: "endless" | "rounds";
  roundLimit?: number;
  roundsPlayed?: number;
  /** Quiénes votaron pasar a la siguiente ronda (solo en el resultado). */
  nextVotes?: string[];
  /** Votos que hacen falta para arrancarla: la mitad de los conectados. */
  nextVotesNeeded?: number;
  /** El anfitrión terminó la partida (modo libre): toca ver el final. */
  ended?: boolean;
}

export interface ColorCorrectoPrivateRole {
  myGuess: string | null;
}

export interface ColorCorrectoReveal {
  target: string;
}
