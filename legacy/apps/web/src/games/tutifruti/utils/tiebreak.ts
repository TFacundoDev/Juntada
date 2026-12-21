import type { TutifrutiRoundState } from "../types/roundView";
import type { StandingEntry } from "./results";

/** "Ana", "Ana y Beto", "Ana, Beto y Caro". */
export function listNames(names: readonly string[]): string {
  if (names.length <= 1) return names[0] ?? "";
  return `${names.slice(0, -1).join(", ")} y ${names[names.length - 1]}`;
}

/** Hay desempate en curso y yo no juego: solo miro. */
export function isTiebreakSpectator(round: TutifrutiRoundState, meId: string | undefined): boolean {
  return Boolean(round.tiebreak && meId && !round.tiebreak.playerIds.includes(meId));
}

/** Quiénes juegan la ronda: toda la sala, o solo los empatados en un desempate. */
export function playingPlayers<T extends { id: string }>(players: readonly T[], round: TutifrutiRoundState): T[] {
  const ids = round.tiebreak?.playerIds;
  return ids ? players.filter(p => ids.includes(p.id)) : [...players];
}

/**
 * En un desempate que el anfitrión mira, los empatados también sortean y
 * confirman la letra (mismo criterio que canControlLetter del engine).
 */
export function tiedPlayerControlsLetter(round: TutifrutiRoundState, hostId: string, meId: string | undefined): boolean {
  const ids = round.tiebreak?.playerIds;
  return Boolean(ids && meId && !ids.includes(hostId) && ids.includes(meId));
}

/** El ganador único del desempate, si ya lo hay (con empate otra vez no hay ganador todavía). */
export function tiebreakWinnerId(round: TutifrutiRoundState): string | null {
  const winners = round.tiebreak?.winnerIds;
  return winners?.length === 1 ? winners[0] : null;
}

/** La ronda de desempate ya se puntuó y quienes la jugaron volvieron a empatar. */
export function tiebreakStillTied(round: TutifrutiRoundState): boolean {
  return (round.tiebreak?.winnerIds?.length ?? 0) > 1;
}

/** ¿Hay dos o más jugadores con el puntaje más alto de la tabla? */
export function hasTopTie(entries: readonly Pick<StandingEntry, "total">[]): boolean {
  if (entries.length < 2) return false;
  const best = Math.max(...entries.map(e => e.total));
  return entries.filter(e => e.total === best).length >= 2;
}

/**
 * Tabla de una ronda de desempate: solo quienes la juegan y solo con los
 * puntos de esa ronda (no se suman al total de la partida).
 */
export function tiebreakStandings(
  players: readonly { id: string; name: string }[],
  playerIds: readonly string[],
  pointsByPlayer: Record<string, number>,
): { before: StandingEntry[]; after: StandingEntry[] } {
  const entries = players
    .filter(p => playerIds.includes(p.id))
    .map(p => {
      const roundPoints = pointsByPlayer[p.id] ?? 0;
      return { id: p.id, name: p.name, before: 0, roundPoints, total: roundPoints };
    });
  return { before: entries, after: [...entries].sort((a, b) => b.total - a.total) };
}
