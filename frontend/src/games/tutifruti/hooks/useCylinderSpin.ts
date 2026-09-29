import { useCallback, useEffect, useMemo, useRef } from "react";
import {
  cylinderGeometry,
  decelerationEnd,
  easeOutQuart,
  frontIndex,
  letterOpacity,
  REDUCED_SPIN_MS,
  SPIN_MS,
  SPIN_TURNS,
  spinEndRotation,
  TICK_GAP_MS,
  tickPitch,
  type CylinderGeometry,
} from "../utils/cylinder";

// Velocidad del giro continuo (mientras el anfitrión espera la letra nueva):
// la misma con la que arranca un giro normal (curva 1-(1-t)^4 → 4·recorrido/duración),
// así pasar de uno a otro no pega un salto.
const LOOP_DEG_PER_MS = (4 * 360 * SPIN_TURNS) / SPIN_MS;

export interface CylinderSpin {
  /** Contenedor del cilindro (el que gira). */
  cylinderRef: React.RefObject<HTMLDivElement>;
  /** Una celda por letra, en el orden de `letters`. */
  cellRefs: React.MutableRefObject<(HTMLDivElement | null)[]>;
  frameRef: React.RefObject<HTMLDivElement>;
  /** Arma (o rearma, al cambiar el ancho) el cilindro para ese ancho de contenedor. */
  build: (containerWidth: number) => void;
  /** Gira ≥4 vueltas hasta dejar `letter` de frente. */
  spinTo: (letter: string, reduced: boolean) => Promise<void>;
  /** Gira sin parar hasta que se llame a `stopAt`. */
  loop: () => void;
  /** Frena el giro continuo hasta `letter`, sin saltos de velocidad. */
  stopAt: (letter: string, reduced: boolean) => Promise<void>;
  /** Celda que quedó de frente (para el pulso de la ganadora). */
  frontCell: () => HTMLDivElement | null;
}

/**
 * Ruleta cilíndrica de letras (spinTo/paintCyl de la referencia). Todo el
 * giro se pinta cuadro a cuadro escribiendo transform/opacidad directo en el
 * DOM: pasar por el estado de React 60 veces por segundo haría re-render de
 * todo el sorteo sin ganar nada.
 */
export function useCylinderSpin(letters: readonly string[], onTick: (pitch: number) => void): CylinderSpin {
  const cylinderRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const geometry = useRef<CylinderGeometry | null>(null);
  const rotation = useRef(0);
  const raf = useRef<number | null>(null);
  const onTickRef = useRef(onTick);
  useEffect(() => {
    onTickRef.current = onTick;
  });

  const count = letters.length;

  const paint = useCallback(
    (rot: number): number => {
      rotation.current = rot;
      const g = geometry.current;
      if (!g || !cylinderRef.current) return frontIndex(rot, count);
      cylinderRef.current.style.transform = `translateZ(${-g.radius}px) rotateY(${rot}deg)`;
      const front = frontIndex(rot, count);
      cellRefs.current.forEach((cell, i) => {
        if (!cell) return;
        cell.style.opacity = letterOpacity(i, rot, count).toFixed(3);
        cell.toggleAttribute("data-front", i === front);
      });
      return front;
    },
    [count],
  );

  const build = useCallback(
    (containerWidth: number) => {
      const g = cylinderGeometry(containerWidth, count);
      geometry.current = g;
      cellRefs.current.forEach((cell, i) => {
        if (!cell) return;
        Object.assign(cell.style, {
          left: `${-g.cellWidth / 2 + 3}px`,
          top: `${-g.cellHeight / 2}px`,
          width: `${g.cellWidth - 6}px`,
          height: `${g.cellHeight}px`,
          fontSize: `${g.fontSize}px`,
          transform: `rotateY(${i * g.step}deg) translateZ(${g.radius}px)`,
        });
      });
      if (frameRef.current) {
        frameRef.current.style.width = `${g.cellWidth + 18}px`;
        frameRef.current.style.height = `${g.cellHeight + 22}px`;
      }
      paint(rotation.current);
    },
    [count, paint],
  );

  const stop = () => {
    if (raf.current !== null) cancelAnimationFrame(raf.current);
    raf.current = null;
  };
  useEffect(() => stop, []);

  // Anima de la rotación actual a `end` con la curva de frenado, sonando un
  // tick (con tono creciente) cada vez que cambia la letra de frente.
  const animateTo = useCallback(
    (end: number, duration: number) =>
      new Promise<void>(resolve => {
        stop();
        const start = rotation.current;
        // El reloj sale siempre de las marcas de requestAnimationFrame (el
        // primer cuadro es t=0): mezclarlo con performance.now() puede
        // desfasarse según el entorno.
        let t0: number | null = null;
        let lastFront = -1;
        let lastTick = Number.NEGATIVE_INFINITY;
        const frame = (now: number) => {
          t0 ??= now;
          const t = Math.min((now - t0) / duration, 1);
          const front = paint(start + (end - start) * easeOutQuart(t));
          if (front !== lastFront) {
            lastFront = front;
            if (now - lastTick > TICK_GAP_MS) {
              onTickRef.current(tickPitch(t));
              lastTick = now;
            }
          }
          if (t < 1) raf.current = requestAnimationFrame(frame);
          else {
            raf.current = null;
            resolve();
          }
        };
        raf.current = requestAnimationFrame(frame);
      }),
    [paint],
  );

  const spinTo = useCallback(
    (letter: string, reduced: boolean) => {
      paint(0);
      return animateTo(spinEndRotation(letters.indexOf(letter), count), reduced ? REDUCED_SPIN_MS : SPIN_MS);
    },
    [animateTo, count, letters, paint],
  );

  const loop = useCallback(() => {
    stop();
    let last: number | null = null;
    let lastFront = -1;
    let lastTick = Number.NEGATIVE_INFINITY;
    const frame = (now: number) => {
      const front = paint(rotation.current - LOOP_DEG_PER_MS * (now - (last ?? now)));
      last = now;
      if (front !== lastFront) {
        lastFront = front;
        if (now - lastTick > TICK_GAP_MS) {
          onTickRef.current(tickPitch(0));
          lastTick = now;
        }
      }
      raf.current = requestAnimationFrame(frame);
    };
    raf.current = requestAnimationFrame(frame);
  }, [paint]);

  const stopAt = useCallback(
    (letter: string, reduced: boolean) => {
      const duration = reduced ? REDUCED_SPIN_MS : SPIN_MS;
      return animateTo(decelerationEnd(rotation.current, LOOP_DEG_PER_MS, letters.indexOf(letter), count, duration), duration);
    },
    [animateTo, count, letters],
  );

  const frontCell = useCallback(() => cellRefs.current[frontIndex(rotation.current, count)] ?? null, [count]);

  return useMemo(
    () => ({ cylinderRef, cellRefs, frameRef, build, spinTo, loop, stopAt, frontCell }),
    [build, spinTo, loop, stopAt, frontCell],
  );
}
