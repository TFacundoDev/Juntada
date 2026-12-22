// Umbrales del veredicto de la referencia v2, de la nota más alta a la más baja.
const VERDICTS: [number, string][] = [
  [9.6, "Ojo de halcón"],
  [9, "Casi perfecto"],
  [8, "Muy cerca"],
  [6.5, "Bien encaminado"],
  [4.5, "Te acordabas algo"],
];

/** Frase del resultado según la nota de la ronda (0 a 10). */
export function verdictFor(score: number): string {
  return VERDICTS.find(([min]) => score >= min)?.[1] ?? "Ni cerca";
}
