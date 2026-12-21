import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { LETTERS } from "@juntada/tutifruti-data";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useAnimationGate } from "../../../components/game-kit/hooks/useAnimationGate";
import { useTutifrutiSfxContext } from "./tutifrutiSfxContext";
import { useCylinderSpin } from "./useCylinderSpin";

export type DrawStage = "spinning" | "revealed";

export interface DrawSequenceInput {
  letter: string | null;
  /** Cambia cada vez que sale una letra nueva (ronda o reroll): dispara un giro. */
  drawId: string | number;
  /** Mientras es true la ruleta gira sin parar (el anfitrión pidió otra letra). */
  looping: boolean;
  /** Girar al montar (primera vez que se ve esta ronda) o mostrar la insignia directo. */
  spinOnMount: boolean;
}

const sleep = (ms: number) => new Promise(r => setTimeout(r, ms));
// Después de revelar, el botón de la pantalla aparece a los 450ms (drawScreen de la referencia).
const ACTIONS_DELAY_MS = 450;

/**
 * Orquesta el sorteo de la referencia: la ruleta gira (whoosh + ticks), la
 * letra ganadora late, la ruleta se achica y aparece la insignia (reveal +
 * vibración). Un sorteo nuevo cancela el que estaba en curso. Con la pestaña
 * oculta o recién vuelta se salta directo al resultado.
 */
export function useDrawSequence({ letter, drawId, looping, spinOnMount }: DrawSequenceInput) {
  const sfx = useTutifrutiSfxContext();
  const reduced = usePrefersReducedMotion();
  const canAnimate = useAnimationGate();
  const spin = useCylinderSpin(LETTERS, pitch => sfx.play("tick", pitch));
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [stage, setStage] = useState<DrawStage>(() => (spinOnMount && letter ? "spinning" : "revealed"));
  const [revealAnimated, setRevealAnimated] = useState(false);
  const [actionsShown, setActionsShown] = useState(!(spinOnMount && letter));
  const run = useRef(0);

  const width = () => rootRef.current?.getBoundingClientRect().width ?? 0;

  // Pantalla de sorteo lista para girar: la ruleta visible y sin el achique del sorteo anterior.
  const showCylinder = useCallback(() => {
    setActionsShown(false);
    setStage("spinning");
    stageRef.current?.getAnimations?.().forEach(a => a.cancel());
    spin.build(width());
  }, [spin]);

  const reveal = useCallback(
    async (token: number, animated: boolean) => {
      if (animated) {
        // La ganadora late y la ruleta se achica; con movimiento reducido, casi instantáneo.
        const cell = spin.frontCell();
        const base = cell?.style.transform ?? "";
        await cell?.animate?.(
          [{ transform: `${base} scale(1)` }, { transform: `${base} scale(1.35)` }, { transform: `${base} scale(1)` }],
          { duration: reduced ? 1 : 380 },
        ).finished;
        await stageRef.current?.animate?.(
          [
            { opacity: 1, transform: "scale(1)" },
            { opacity: 0, transform: "scale(.6)" },
          ],
          { duration: reduced ? 1 : 220, easing: "ease-in", fill: "forwards" },
        ).finished;
      }
      if (token !== run.current) return;
      setRevealAnimated(animated && !reduced);
      setStage("revealed");
      if (animated) {
        sfx.play("reveal");
        sfx.vibrate(40);
        if (!reduced) await sleep(ACTIONS_DELAY_MS);
      }
      if (token === run.current) setActionsShown(true);
    },
    [reduced, sfx, spin],
  );

  const draw = useCallback(
    async (target: string) => {
      const token = ++run.current;
      if (!canAnimate()) return reveal(token, false);
      showCylinder();
      await sleep(250);
      if (token !== run.current) return;
      sfx.play("whoosh");
      await spin.spinTo(target, reduced);
      if (token === run.current) await reveal(token, true);
    },
    [canAnimate, reduced, reveal, sfx, spin, showCylinder],
  );

  // Primer montaje: girar hasta la letra de esta ronda, o mostrarla directo.
  useLayoutEffect(() => {
    spin.build(width());
    if (spinOnMount && letter) void draw(letter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Letra nueva sin haberla pedido uno (invitado, o el sorteo local): giro
  // completo. Se compara contra el último drawId visto (no un "primer render")
  // para que correr el efecto dos veces (StrictMode) no gire de más.
  const lastDrawId = useRef(drawId);
  useEffect(() => {
    if (lastDrawId.current === drawId) return;
    lastDrawId.current = drawId;
    if (!looping && letter) void draw(letter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [drawId]);

  // El anfitrión pidió otra letra: gira sin parar y frena cuando llega.
  const wasLooping = useRef(false);
  useEffect(() => {
    if (looping && !wasLooping.current) {
      wasLooping.current = true;
      ++run.current;
      showCylinder();
      // Con movimiento reducido no hay giro en loop: la ruleta espera quieta.
      if (canAnimate() && !reduced) {
        sfx.play("whoosh");
        spin.loop();
      }
    } else if (!looping && wasLooping.current && letter) {
      wasLooping.current = false;
      const token = ++run.current;
      void spin.stopAt(letter, reduced || !canAnimate()).then(() => {
        if (token === run.current) void reveal(token, true);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [looping]);

  // El cilindro se recalcula al cambiar el ancho del contenedor.
  useEffect(() => {
    const el = rootRef.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(() => spin.build(width()));
    observer.observe(el);
    return () => observer.disconnect();
  }, [spin]);

  return { spin, rootRef, stageRef, stage, revealAnimated, actionsShown };
}
