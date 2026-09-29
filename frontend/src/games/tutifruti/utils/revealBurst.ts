// Las 14 letras chicas que salen disparadas de la insignia al revelar la
// letra (drawScreen de la referencia): dirección al azar, distancia 110-170px
// y un giro de hasta 90° para cada lado.

export interface BurstLetter {
  letter: string;
  dx: number;
  dy: number;
  rotate: number;
}

export const BURST_COUNT = 14;

export function buildRevealBurst(letters: readonly string[], random: () => number = Math.random): BurstLetter[] {
  return Array.from({ length: BURST_COUNT }, () => {
    const letter = letters[Math.floor(random() * letters.length)];
    const angle = random() * Math.PI * 2;
    const distance = 110 + random() * 60;
    return { letter, dx: Math.cos(angle) * distance, dy: Math.sin(angle) * distance, rotate: -90 + random() * 180 };
  });
}
