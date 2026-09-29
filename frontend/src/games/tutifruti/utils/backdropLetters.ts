// Letras que flotan detrás de las pantallas de Tutifruti (#bgLetters de
// docs/referencias/tutifruti-referencia-v2.html): cantidad, rangos de tamaño,
// posición, giro y duración tal cual la referencia.

export interface BackdropLetter {
  letter: string;
  /** % del ancho. */
  left: number;
  /** % del alto; arranca también por debajo de la pantalla (hasta 120 %). */
  top: number;
  fontSize: number;
  /** Giro inicial y final en grados (--r0 → --r1 del keyframe tf-drift). */
  rotateFrom: number;
  rotateTo: number;
  durationSeconds: number;
  /** Negativo: cada letra arranca en un punto distinto de su recorrido. */
  delaySeconds: number;
}

export const BACKDROP_LETTER_COUNT = 18;

export function buildBackdropLetters(letters: readonly string[], random: () => number = Math.random): BackdropLetter[] {
  const between = (min: number, max: number) => min + random() * (max - min);
  return Array.from({ length: BACKDROP_LETTER_COUNT }, () => ({
    letter: letters[Math.floor(random() * letters.length)],
    left: between(-5, 95),
    top: between(10, 120),
    fontSize: between(30, 110),
    rotateFrom: between(-30, 30),
    rotateTo: between(-60, 60),
    durationSeconds: between(40, 90),
    delaySeconds: -between(0, 60),
  }));
}
