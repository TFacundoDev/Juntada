// Geometría y cuentas de la ruleta cilíndrica (buildCyl / paintCyl / spinTo
// de docs/referencias/tutifruti-referencia-v2.html). Sin DOM: el componente
// solo aplica estos números.

import { CONTAINER_COMPU_PX } from "./breakpoints";

/** Ancho del contenedor desde el que la ruleta usa su tamaño de compu. */
export const WIDE_CONTAINER_PX = CONTAINER_COMPU_PX;
export const SPIN_MS = 3800;
export const REDUCED_SPIN_MS = 600;
export const SPIN_TURNS = 4;
/** Como mucho un tick cada tanto, aunque pasen letras más rápido. */
export const TICK_GAP_MS = 45;

export interface CylinderGeometry {
  cellWidth: number;
  fontSize: number;
  cellHeight: number;
  radius: number;
  step: number;
}

export function cylinderGeometry(containerWidth: number, letterCount: number): CylinderGeometry {
  const wide = containerWidth >= WIDE_CONTAINER_PX;
  const cellWidth = wide ? 90 : 66;
  return {
    cellWidth,
    fontSize: wide ? 80 : 58,
    cellHeight: wide ? 124 : 90,
    radius: Math.round(cellWidth / (2 * Math.tan(Math.PI / letterCount))),
    step: 360 / letterCount,
  };
}

/** Índice de la letra que queda de frente con el cilindro girado `rotation` grados. */
export function frontIndex(rotation: number, letterCount: number): number {
  const step = 360 / letterCount;
  return ((Math.round(-rotation / step) % letterCount) + letterCount) % letterCount;
}

/** Las letras se apagan a medida que se van hacia los costados del cilindro. */
export function letterOpacity(index: number, rotation: number, letterCount: number): number {
  const angle = ((index * 360) / letterCount + rotation) * (Math.PI / 180);
  return 0.06 + 0.94 * Math.pow(Math.max(0, Math.cos(angle)), 3);
}

/** Rotación final para que `targetIndex` quede de frente tras `turns` vueltas completas. */
export function spinEndRotation(targetIndex: number, letterCount: number, turns = SPIN_TURNS): number {
  return -(targetIndex * (360 / letterCount)) - 360 * turns;
}

/** Desaceleración de la ruleta: arranca rápido y frena suave. */
export function easeOutQuart(t: number): number {
  return 1 - Math.pow(1 - t, 4);
}

/** El tick sube de tono a medida que la ruleta frena (t de 0 a 1). */
export function tickPitch(t: number): number {
  return 0.8 + t * 0.6;
}

/**
 * Para frenar desde un giro continuo sin un salto de velocidad: con la curva
 * easeOutQuart la velocidad inicial es 4·distancia/duración, así que la
 * distancia que empata la velocidad actual es v·duración/4. Se redondea a la
 * primera posición (hacia adelante) donde `targetIndex` queda de frente.
 */
export function decelerationEnd(
  current: number,
  degreesPerMs: number,
  targetIndex: number,
  letterCount: number,
  durationMs = SPIN_MS,
): number {
  const wanted = current - (Math.abs(degreesPerMs) * durationMs) / 4;
  const aligned = -(targetIndex * (360 / letterCount));
  const turnsBack = Math.ceil((aligned - wanted) / 360);
  return aligned - turnsBack * 360;
}
