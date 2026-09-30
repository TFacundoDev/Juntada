// Tiempos de la revelación del resultado (resultPhase de la referencia v2),
// en ms desde que aparece la pantalla. Con movimiento reducido las
// animaciones duran casi nada, como en la referencia (los conteos no).

export interface RevealTimeline {
  sweepAt: number;
  scoreAt: number;
  verdictAt: number;
  wheelAt: number;
  targetAt: number;
  /** Cuándo cae cada punto, del peor al mejor. */
  dotsAt: number[];
  tableAt: number;
  reorderAt: number;
  doneAt: number;
}

export const SEAM_MS = 300;
export const SWEEP_MS = 650;
export const SCORE_COUNT_MS = 1300;
export const TOTAL_COUNT_MS = 800;
export const REORDER_MS = 600;

export function revealTimeline(dots: number, reduced: boolean): RevealTimeline {
  const sweepAt = SEAM_MS;
  const scoreAt = sweepAt + (reduced ? 1 : SWEEP_MS);
  const verdictAt = scoreAt + SCORE_COUNT_MS;
  const wheelAt = verdictAt + 500;
  const targetAt = wheelAt + 250;
  const firstDot = targetAt + 250;
  const spacing = reduced ? 30 : 320;
  const dotsAt = Array.from({ length: dots }, (_, i) => firstDot + i * spacing);
  const tableAt = firstDot + dots * spacing + 300;
  const reorderAt = tableAt + TOTAL_COUNT_MS;
  const doneAt = reorderAt + 300;
  return { sweepAt, scoreAt, verdictAt, wheelAt, targetAt, dotsAt, tableAt, reorderAt, doneAt };
}
