// Resultados de una ronda como datos, sin React: mis palabras, la tabla de
// todas las respuestas y el orden de la tabla de posiciones antes y después
// de sumar la ronda. Todo sale de lo que ya calculó el servidor
// (breakdown, pointsByPlayer y config.score); acá no se recalcula puntaje.
import type { TutifrutiAnswerBreakdown, TutifrutiCategory } from "../types/roundView";

export type PointsKind = "uni" | "half" | "zero" | "normal";

/** 20 = única (dorado), 5 = repetida (naranja), 0 = no vale (tachado), 10 = normal. */
export function pointsKind(points: number): PointsKind {
  if (points >= 20) return "uni";
  if (points === 5) return "half";
  if (points === 0) return "zero";
  return "normal";
}

type Breakdown = Record<string, Record<string, TutifrutiAnswerBreakdown>>;

export interface WordChip {
  category: TutifrutiCategory;
  word: string;
  points: number;
  kind: PointsKind;
}

/** Mis palabras de la ronda (las categorías que dejé en blanco no van). */
export function myWordChips(categories: readonly TutifrutiCategory[], breakdown: Breakdown, meId: string | undefined): WordChip[] {
  const mine = (meId && breakdown[meId]) || {};
  return categories.flatMap(category => {
    const b = mine[category.id];
    return b?.word ? [{ category, word: b.word, points: b.points, kind: pointsKind(b.points) }] : [];
  });
}

export interface MatrixRow {
  id: string;
  name: string;
  /** Una celda por categoría; null = sin respuesta. */
  cells: ({ word: string; points: number; kind: PointsKind } | null)[];
  total: number;
}

/** "Todas las respuestas": jugadores × categorías, con el total de la ronda. */
export function answersMatrix(
  categories: readonly TutifrutiCategory[],
  players: readonly { id: string; name: string }[],
  breakdown: Breakdown,
  pointsByPlayer: Record<string, number>,
): MatrixRow[] {
  return players.map(p => ({
    id: p.id,
    name: p.name,
    cells: categories.map(c => {
      const b = breakdown[p.id]?.[c.id];
      return b?.word ? { word: b.word, points: b.points, kind: pointsKind(b.points) } : null;
    }),
    total: pointsByPlayer[p.id] ?? 0,
  }));
}

export interface StandingEntry {
  id: string;
  name: string;
  before: number;
  roundPoints: number;
  total: number;
}

/**
 * Tabla de posiciones: el total con la ronda ya sumada (config.score) y el de
 * antes (total − puntos de la ronda). `before` viene ordenado por el total
 * anterior y `after` por el nuevo; los empates respetan el orden de la sala.
 */
export function standings(
  players: readonly { id: string; name: string }[],
  score: Record<string, number>,
  pointsByPlayer: Record<string, number>,
): { before: StandingEntry[]; after: StandingEntry[] } {
  const entries = players.map(p => {
    const total = score[p.id] ?? 0;
    const roundPoints = pointsByPlayer[p.id] ?? 0;
    return { id: p.id, name: p.name, before: total - roundPoints, roundPoints, total };
  });
  const by = (key: "before" | "total") => [...entries].sort((a, b) => b[key] - a[key]);
  return { before: by("before"), after: by("total") };
}
