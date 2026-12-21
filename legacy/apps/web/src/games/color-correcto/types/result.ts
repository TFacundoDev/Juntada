/** Un jugador en el resultado de la ronda, igual online y en local. */
export interface ResultPlayer {
  id: string;
  name: string;
  /** null = no llegó a elegir (se terminó la ronda sin su intento). */
  guess: string | null;
  score: number | null;
  /** Total acumulado antes y después de esta ronda. */
  before: number;
  after: number;
}
