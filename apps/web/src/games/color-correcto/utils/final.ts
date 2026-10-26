// Cierre de la partida (modo por rondas): quién ganó, los textos y la paleta
// de cada ronda. Igual online (room.roundHistory) y en local.

export interface PlayedRound {
  target: string;
  guesses: Record<string, string>;
  scores: Record<string, number>;
}

export interface FinalPlayer {
  id: string;
  name: string;
  total: number;
}

export interface PaletteCell {
  id: string;
  name: string;
  guess: string;
  score: number;
}

export interface PaletteRow {
  target: string;
  cells: PaletteCell[];
}

const cents = (n: number) => Math.round(n * 100);

/** Los de mayor total (varios si empatan al centésimo, como se muestran). */
export function winnersOf(players: FinalPlayer[]): FinalPlayer[] {
  if (players.length === 0) return [];
  const top = Math.max(...players.map(p => cents(p.total)));
  return players.filter(p => cents(p.total) === top);
}

function joinNames(names: string[]): string {
  return names.length <= 1 ? (names[0] ?? "") : `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`;
}

/** "¡Ganaste!", "Ganó X" o, con empate, "Ganaron X e Y" ("vos" primero si estás). */
export function finalTitle(winners: FinalPlayer[], meId: string | null): string {
  const mine = winners.some(w => w.id === meId);
  if (winners.length === 1) return mine ? "¡Ganaste!" : `Ganó ${winners[0].name}`;
  const names = winners.filter(w => w.id !== meId).map(w => w.name);
  return `Ganaron ${joinNames(mine ? ["vos", ...names] : names)}`;
}

export function finalSubtitle(points: number, rounds: number): string {
  return `${points.toFixed(2)} puntos en ${rounds} ${rounds === 1 ? "ronda" : "rondas"} · la paleta de la partida:`;
}

/**
 * Una fila por ronda: el color real y el de cada jugador que eligió (en el
 * orden de la sala). room.roundHistory llega sin tipo, así que una ronda
 * incompleta se saltea en vez de romper la pantalla.
 */
export function paletteRows(history: Partial<PlayedRound>[], players: { id: string; name: string }[]): PaletteRow[] {
  return history
    .filter((r): r is PlayedRound => typeof r.target === "string" && r.guesses != null && r.scores != null)
    .map(r => ({
      target: r.target,
      cells: players
        .filter(p => r.guesses[p.id] != null && r.scores[p.id] != null)
        .map(p => ({ id: p.id, name: p.name, guess: r.guesses[p.id], score: r.scores[p.id] })),
    }));
}

// Cascada de la paleta: cada fila 250 ms después de la anterior y, dentro
// de la fila, las fichas de a 60 ms detrás del color real.
export const tileDelay = (row: number) => row * 250;
export const chipDelay = (row: number, i: number) => row * 250 + 200 + i * 60;
