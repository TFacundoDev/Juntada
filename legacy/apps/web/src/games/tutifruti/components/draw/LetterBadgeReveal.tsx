import { useLayoutEffect, useRef, useState } from "react";
import { LETTERS } from "@juntada/tutifruti-data";
import { buildRevealBurst } from "../../utils/revealBurst";
import { BadgeBox, LetterBadge } from "./LetterBadge";

// Tiempos y curvas de drawScreen de la referencia.
const BADGE_IN: Keyframe[] = [
  { transform: "scale(.2) rotate(-25deg)", opacity: 0 },
  { transform: "scale(1.12) rotate(4deg)", opacity: 1, offset: 0.65 },
  { transform: "scale(1) rotate(0)" },
];
const BOUNCE = "cubic-bezier(.34,1.56,.64,1)";
const OUT_EASE = "cubic-bezier(.2,.8,.3,1)";
const RING_SCALES = [1.9, 2.4];

/**
 * La letra sorteada en su insignia. Con `animate` entra girando con rebote,
 * dos anillos se expanden y 14 letras chicas salen disparadas; sin animar
 * (reconexión, otra pestaña, movimiento reducido) aparece quieta.
 */
export function LetterBadgeReveal({ letter, animate }: { letter: string; animate: boolean }) {
  const badgeRef = useRef<HTMLDivElement>(null);
  const ringRefs = useRef<(HTMLDivElement | null)[]>([]);
  const burstRefs = useRef<(HTMLSpanElement | null)[]>([]);
  // Se sortean una vez por revelación; se van del DOM al terminar su vuelo.
  const [burst, setBurst] = useState(() => (animate ? buildRevealBurst(LETTERS) : []));

  useLayoutEffect(() => {
    if (!animate || typeof badgeRef.current?.animate !== "function") return;
    badgeRef.current.animate(BADGE_IN, { duration: 520, easing: BOUNCE });
    ringRefs.current.forEach((ring, i) =>
      ring?.animate(
        [
          { transform: "scale(1)", opacity: 0.8 },
          { transform: `scale(${RING_SCALES[i]})`, opacity: 0 },
        ],
        { duration: 900, delay: 120 + i * 140, easing: "ease-out" },
      ),
    );
    const flights = burst.map((b, i) =>
      burstRefs.current[i]?.animate(
        [
          { transform: "translate(-50%,-50%) scale(.4)", opacity: 1 },
          { transform: `translate(calc(-50% + ${b.dx}px), calc(-50% + ${b.dy}px)) scale(1) rotate(${b.rotate}deg)`, opacity: 0 },
        ],
        { duration: 900, delay: 100, easing: OUT_EASE, fill: "forwards" },
      ),
    );
    void Promise.all(flights.map(f => f?.finished)).then(
      () => setBurst([]),
      () => {},
    );
    // Solo al montar: cada revelación es un montaje nuevo (key = letra).
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <BadgeBox>
      {RING_SCALES.map((_, i) => (
        <div
          key={i}
          ref={el => {
            ringRefs.current[i] = el;
          }}
          className="pointer-events-none absolute inset-0 rounded-full border-[3px] border-play-accent-strong opacity-0"
        />
      ))}
      <LetterBadge ref={badgeRef}>{letter}</LetterBadge>
      {burst.map((b, i) => (
        <span
          key={i}
          aria-hidden="true"
          ref={el => {
            burstRefs.current[i] = el;
          }}
          className="pointer-events-none absolute top-1/2 left-1/2 font-unbounded text-lg font-extrabold text-play-accent-strong opacity-0"
        >
          {b.letter}
        </span>
      ))}
    </BadgeBox>
  );
}
