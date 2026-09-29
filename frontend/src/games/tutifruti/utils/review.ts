// La revisión como datos, sin React: filas de cada categoría con el veredicto
// del package de puntaje (el mismo que aplica el servidor al cerrar la ronda),
// cuándo se ve el sello y la etiqueta "¡única!", el aviso de palabras sin
// votos y el paginado del celular.
import { POINTS, scoreCategory } from "@juntada/tutifruti-scoring";
import type { TutifrutiCategory } from "../types/roundView";

export interface ReviewVote {
  voterId: string;
  valid: boolean;
}

export interface ReviewRowModel {
  playerId: string;
  word: string;
  valid: boolean;
  wrongLetter: boolean;
  duplicate: boolean;
  mine: boolean;
  /** En el orden en que llegaron. */
  votes: ReviewVote[];
  myVote: boolean | undefined;
  /** VALE / NO VALE: con al menos un voto, o de entrada si no empieza con la letra. */
  stampVisible: boolean;
  /** "¡única! · 20": la única válida, recién cuando todas las palabras tienen algún voto (así no parpadea al empezar). */
  unique: boolean;
}

export interface ReviewCategoryModel {
  category: TutifrutiCategory;
  rows: ReviewRowModel[];
}

type Marks = Record<string, Record<string, Record<string, boolean>>>;

export function buildReviewCategories({
  categories,
  answers,
  marks,
  letter,
  order,
  meId,
}: {
  categories: readonly TutifrutiCategory[];
  answers: Record<string, Record<string, string>>;
  marks: Marks;
  letter: string;
  /** Orden mezclado de los jugadores (anónimo: no se sabe de quién es cada palabra). */
  order: readonly string[];
  meId: string | undefined;
}): ReviewCategoryModel[] {
  const participantIds = Object.keys(answers);
  return categories
    .map(category => {
      const words: Record<string, string | undefined> = {};
      const catMarks: Record<string, Record<string, boolean> | undefined> = {};
      participantIds.forEach(pid => {
        words[pid] = answers[pid]?.[category.id];
        catMarks[pid] = marks[pid]?.[category.id];
      });
      const verdicts = scoreCategory({ participantIds, words, marks: catMarks, letter });
      // Un "texto" de solo espacios cuenta como vacío: no es una fila para votar.
      const ids = order.filter(pid => verdicts[pid]?.word);
      const votesOf = (pid: string) => Object.entries(catMarks[pid] || {}).map(([voterId, valid]) => ({ voterId, valid }));
      const allVoted = ids.every(pid => votesOf(pid).length > 0);
      const rows = ids.map(pid => {
        const v = verdicts[pid];
        const votes = votesOf(pid);
        return {
          playerId: pid,
          word: v.word,
          valid: v.valid,
          wrongLetter: v.wrongLetter,
          duplicate: v.duplicate,
          mine: pid === meId,
          votes,
          myVote: meId ? catMarks[pid]?.[meId] : undefined,
          stampVisible: votes.length > 0 || v.wrongLetter,
          unique: allVoted && v.points === POINTS.unique,
        };
      });
      return { category, rows };
    })
    .filter(c => c.rows.length > 0);
}

export function unvotedCount(categories: readonly ReviewCategoryModel[]): number {
  return categories.reduce((n, c) => n + c.rows.filter(r => r.votes.length === 0).length, 0);
}

/** "N palabras sin votos: cuentan como válidas" (singular con 1; nada con 0). */
export function unvotedNote(n: number): string {
  if (n === 0) return "";
  return `${n} palabra${n === 1 ? "" : "s"} sin votos: cuentan como válidas`;
}

/** Tocar el voto ya elegido lo retira (null); si no, vota eso. */
export function nextVote(current: boolean | undefined, tapped: boolean): boolean | null {
  return current === tapped ? null : tapped;
}

/** Deslizar más de 60px: hacia la izquierda avanza, hacia la derecha vuelve. */
export const SWIPE_MIN_PX = 60;
export function swipeStep(dx: number): -1 | 0 | 1 {
  if (Math.abs(dx) <= SWIPE_MIN_PX) return 0;
  return dx < 0 ? 1 : -1;
}
