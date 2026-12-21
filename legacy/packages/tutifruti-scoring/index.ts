// Tutifruti scoring for one category of one round. Extracted verbatim from
// the backend engine's finishRound so the frontend review screen (stamps,
// "¡única!" tag, "repetida" tag) can show exactly the verdict the server
// will apply, instead of re-deriving it with its own arithmetic.
import { normalizeWord, startsWithLetter } from "@juntada/tutifruti-words";

export interface AnswerBreakdown {
  word: string;
  valid: boolean;
  wrongLetter: boolean;
  duplicate: boolean;
  points: number;
  ticks: number;
  crosses: number;
}

export interface CategoryScoringInput {
  /** Who was in the round when it started — scoring stays pinned to them. */
  participantIds: string[];
  /** Raw word each participant wrote for this category (missing = blank). */
  words: Record<string, string | undefined>;
  /** Votes on each participant's word: marks[authorId][voterId] = valid? */
  marks: Record<string, Record<string, boolean> | undefined>;
  letter: string;
}

export const POINTS = { unique: 20, valid: 10, duplicate: 5, invalid: 0 } as const;

export function scoreCategory({ participantIds, words, marks, letter }: CategoryScoringInput): Record<string, AnswerBreakdown> {
  const trimmed: Record<string, string> = {};
  participantIds.forEach(pid => {
    trimmed[pid] = (words[pid] || "").trim();
  });

  // Counted over every non-blank word, before votes: a word repeated by
  // someone whose copy later gets voted down still counts as repeated.
  const normalizedCounts: Record<string, number> = {};
  participantIds.forEach(pid => {
    const norm = normalizeWord(trimmed[pid]);
    if (!norm) return;
    normalizedCounts[norm] = (normalizedCounts[norm] || 0) + 1;
  });

  const partial: Record<string, Omit<AnswerBreakdown, "points">> = {};
  participantIds.forEach(pid => {
    const word = trimmed[pid];
    if (!word) {
      partial[pid] = { word: "", valid: false, wrongLetter: false, duplicate: false, ticks: 0, crosses: 0 };
      return;
    }
    const values = Object.values(marks[pid] || {});
    const ticks = values.filter(v => v === true).length;
    const crosses = values.filter(v => v === false).length;
    // A word that doesn't even start with the round's letter is invalid
    // no matter how anyone voted — no amount of ticks saves it.
    const wrongLetter = !startsWithLetter(word, letter);
    // No votes at all defaults to valid; otherwise invalid votes tying or
    // outnumbering valid ones rejects the word.
    const noVotes = ticks + crosses === 0;
    const valid = !wrongLetter && (noVotes || ticks > crosses);
    const duplicate = valid && normalizedCounts[normalizeWord(word)] > 1;
    partial[pid] = { word, valid, wrongLetter, duplicate, ticks, crosses };
  });

  // Being the only one to land a valid word beats splitting points with dupes.
  const validCount = participantIds.filter(pid => partial[pid].valid).length;

  const result: Record<string, AnswerBreakdown> = {};
  participantIds.forEach(pid => {
    const b = partial[pid];
    const points = !b.valid ? POINTS.invalid : validCount === 1 ? POINTS.unique : b.duplicate ? POINTS.duplicate : POINTS.valid;
    result[pid] = { ...b, points };
  });
  return result;
}
