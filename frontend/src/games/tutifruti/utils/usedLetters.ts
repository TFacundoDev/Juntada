// Letras de las rondas ya jugadas, para la fila "Ya salieron:". El historial
// llega como `unknown[]` (cada juego guarda lo suyo): acá se lee solo el
// campo `letter` de Tutifruti, ignorando lo que no tenga esa forma.
export function lettersFromHistory(roundHistory: readonly unknown[]): string[] {
  return roundHistory.flatMap(entry => {
    const letter = (entry as { letter?: unknown } | null)?.letter;
    return typeof letter === "string" ? [letter] : [];
  });
}
