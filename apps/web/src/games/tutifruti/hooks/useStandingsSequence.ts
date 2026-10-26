import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useAnimationGate } from "../../../components/game-kit/hooks/useAnimationGate";
import { useTutifrutiSfxContext } from "./tutifrutiSfxContext";
import type { StandingEntry } from "../utils/results";

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
const COUNT_MS = 700;
const FLIP_MS = 650;

type Els = Record<string, HTMLElement | null>;

/**
 * La tabla de posiciones de la referencia, paso a paso: cada fila suma
 * "+puntos" contando (con `count`) y después su total; las filas se
 * reordenan con FLIP; la corona cae sobre el primero y, si soy yo, fanfarria,
 * confeti y vibración (si no, `stampOk`). Con `counting` false (tabla final)
 * va directo a la corona. Al reconectar o con movimiento reducido se ve el
 * estado final sin animar.
 */
export function useStandingsSequence({
  before,
  after,
  meId,
  counting,
  startDelayMs,
}: {
  before: StandingEntry[];
  after: StandingEntry[];
  meId: string | undefined;
  counting: boolean;
  startDelayMs: number;
}) {
  const sfx = useTutifrutiSfxContext();
  const reduced = usePrefersReducedMotion();
  const canAnimate = useAnimationGate();
  const [animated] = useState(() => !reduced && canAnimate());
  const [order, setOrder] = useState(animated && counting ? before : after);
  const [done, setDone] = useState(!animated);
  // Ya se sumó la ronda: el render pasa a mostrar "+puntos" y el total nuevo
  // (si no, el re-render del reordenamiento pisaría lo que se contó a mano).
  const [counted, setCounted] = useState(!animated || !counting);
  const [confetti, setConfetti] = useState(false);
  const rows = useRef<Els>({});
  const plus = useRef<Els>({});
  const totals = useRef<Els>({});
  const crowns = useRef<Els>({});

  const countUp = (stale: () => boolean, el: HTMLElement | null, from: number, to: number, prefix = "") =>
    new Promise<void>(resolve => {
      let t0: number | null = null;
      let last = from;
      const frame = (now: number) => {
        if (stale() || !el) return resolve();
        t0 ??= now;
        const t = Math.min((now - t0) / COUNT_MS, 1);
        const v = Math.round(from + (to - from) * (1 - Math.pow(1 - t, 3)));
        el.textContent = `${prefix}${v}`;
        if (v !== last) {
          last = v;
          sfx.play("count");
        }
        if (t < 1) requestAnimationFrame(frame);
        else resolve();
      };
      requestAnimationFrame(frame);
    });

  useEffect(() => {
    if (!animated) return;
    // Cada corrida se corta sola al desmontar (StrictMode corre el efecto dos veces).
    let active = true;
    const stale = () => !active;
    void (async () => {
      await sleep(startDelayMs);
      if (stale()) return;
      if (counting) {
        await Promise.all(
          before.map(async e => {
            plus.current[e.id]?.animate?.(
              [
                { opacity: 0, transform: "translateY(6px)" },
                { opacity: 1, transform: "none" },
              ],
              { duration: 250, fill: "forwards" },
            );
            await countUp(stale, plus.current[e.id], 0, e.roundPoints, "+");
            await countUp(stale, totals.current[e.id], e.before, e.total);
          }),
        );
        if (stale()) return;
        flushSync(() => setCounted(true));
        await sleep(300);
        if (stale()) return;
        // FLIP: dónde estaba cada fila, reordenar ya, y animar desde ahí.
        const tops = new Map(after.map(e => [e.id, rows.current[e.id]?.getBoundingClientRect().top ?? 0]));
        flushSync(() => setOrder(after));
        after.forEach(e => {
          const el = rows.current[e.id];
          const dy = (tops.get(e.id) ?? 0) - (el?.getBoundingClientRect().top ?? 0);
          if (dy)
            el?.animate?.([{ transform: `translateY(${dy}px)` }, { transform: "none" }], {
              duration: FLIP_MS,
              easing: "cubic-bezier(.5,0,.2,1)",
            });
        });
        await sleep(FLIP_MS + 50);
      }
      if (stale() || after.length === 0) return;
      crowns.current[after[0].id]?.animate?.(
        [
          { opacity: 0, transform: "translate(-50%,-30px) rotate(-20deg)" },
          { opacity: 1, transform: "translate(-50%,2px) rotate(8deg)" },
          { opacity: 1, transform: "translate(-50%,0) rotate(0)" },
        ],
        { duration: 500, fill: "forwards", easing: "ease-out" },
      );
      if (after[0].id === meId) {
        sfx.play("fanfare");
        sfx.vibrate([30, 40, 30, 40, 80]);
        setConfetti(true);
      } else sfx.play("stampOk");
      setDone(true);
    })();
    return () => {
      active = false;
    };
    // La secuencia corre una vez por pantalla de resultados.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { order, done, animated, counted, confetti, refs: { rows, plus, totals, crowns } };
}
