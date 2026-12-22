import type { ResultPlayer } from "../types/result";
import { verdictFor } from "./verdict";

export type Guesser = ResultPlayer & { guess: string; score: number };

export function guessersOf(players: ResultPlayer[]): Guesser[] {
  return players.filter((p): p is Guesser => p.guess != null && p.score != null);
}

/** Chips del visor: de la mejor nota a la peor. */
export function byScoreDesc(guessers: Guesser[]): Guesser[] {
  return [...guessers].sort((a, b) => b.score - a.score);
}

/** Orden en que caen los puntos en la rueda: del peor al mejor. */
export function dropOrder(guessers: Guesser[]): Guesser[] {
  return [...guessers].sort((a, b) => a.score - b.score);
}

/** Filas de la tabla por el total de antes (al revelar) o el nuevo (después del reordenamiento). */
export function tableOrder(players: ResultPlayer[], by: "before" | "after"): ResultPlayer[] {
  return [...players].sort((a, b) => b[by] - a[by]);
}

/**
 * A quién mira el visor al abrirse: a mí si elegí; si no (modo local, o no
 * jugué esta ronda), al mejor de la ronda.
 */
export function initialFocus(guessers: Guesser[], meId: string | null): string | null {
  if (meId && guessers.some(g => g.id === meId)) return meId;
  return byScoreDesc(guessers)[0]?.id ?? null;
}

/** Siguiente o anterior con ← →, dando la vuelta en los extremos. */
export function cycleFocus(ids: string[], current: string | null, dir: 1 | -1): string | null {
  if (ids.length === 0) return null;
  const i = current == null ? -1 : ids.indexOf(current);
  return ids[(i + dir + ids.length) % ids.length];
}

// Cuánto hay que deslizar el visor para cambiar de jugador.
export const SWIPE_PX = 40;

/** Deslizar a la izquierda = siguiente, a la derecha = anterior. */
export function swipeDirection(dx: number): 1 | -1 | 0 {
  if (Math.abs(dx) <= SWIPE_PX) return 0;
  return dx < 0 ? 1 : -1;
}

/** El veredicto, con el nombre adelante cuando no es el mío. */
export function verdictLine(score: number, name: string | null): string {
  return name ? `${name}: ${verdictFor(score)}` : verdictFor(score);
}

/** Etiqueta de la mitad derecha del visor y el aviso de a quién estás mirando. */
export function viewerLabels(name: string | null): { half: string; watching: string | null } {
  return name ? { half: name, watching: `Estás viendo el color de ${name}` } : { half: "Vos", watching: null };
}

export function verdictVibration(score: number): number | number[] {
  return score >= 9 ? [30, 40, 80] : 20;
}

export const CONFETTI_MIN_SCORE = 9;

export const formatPoints = (n: number) => n.toFixed(2);
