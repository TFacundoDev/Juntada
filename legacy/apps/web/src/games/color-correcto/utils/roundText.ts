// Textos de ronda de la referencia v2, conectados a la configuración real:
// en modo sin fin no hay total ni "última".

export interface RoundInfo {
  /** 1-based. */
  number: number;
  /** null en modo sin fin. */
  total: number | null;
}

/** "Ronda N/M", o "Ronda N" en modo sin fin. */
export function roundLabel({ number, total }: RoundInfo): string {
  return total == null ? `Ronda ${number}` : `Ronda ${number}/${total}`;
}

/** Subtítulo de la intro: primera, última (solo con total) o una del medio. */
export function introSubtitle({ number, total }: RoundInfo): string {
  if (number === 1) return "Mirá bien. Se ve una sola vez.";
  if (total != null && number >= total) return "Última. Todo se define acá.";
  return "Otra vez: memorizá y recreá.";
}
