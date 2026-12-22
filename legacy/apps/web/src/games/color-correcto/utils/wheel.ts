import type { Hsl } from "@juntada/color-correcto-scoring";

// Los puntos más saturados quedan al 92 % del radio para no pisar el borde.
const RADIUS_FACTOR = 0.92;

/**
 * Posición [x, y] de un color en la rueda de `size` px: el ángulo es el tono
 * (0° arriba, en sentido horario) y la distancia al centro, la saturación.
 */
export function wheelPosition({ h, s }: Hsl, size: number): [number, number] {
  const radius = (size / 2) * RADIUS_FACTOR * (s / 100);
  const angle = (h * Math.PI) / 180;
  return [size / 2 + Math.sin(angle) * radius, size / 2 - Math.cos(angle) * radius];
}
