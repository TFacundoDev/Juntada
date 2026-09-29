import { useEffect, useState, type CSSProperties } from "react";

interface Piece {
  id: number;
  left: number;
  color: string;
  dx: number;
  rot: number;
  ms: number;
  delay: number;
}

const COUNT = 70;
const rand = (a: number, b: number) => a + Math.random() * (b - a);

function makePieces(colors: string[]): Piece[] {
  return Array.from({ length: COUNT }, (_, i) => ({
    id: i,
    left: rand(0, 100),
    color: colors[i % colors.length],
    dx: rand(-80, 80),
    rot: rand(360, 1080),
    ms: rand(1800, 3000),
    delay: rand(0, 300),
  }));
}

/** Lluvia de papelitos con los colores dados (se monta una vez y se va sola). */
export function Confetti({ colors }: { colors: string[] }) {
  const [pieces, setPieces] = useState(() => makePieces(colors));
  useEffect(() => {
    const id = setTimeout(() => setPieces([]), 3400);
    return () => clearTimeout(id);
  }, []);

  return (
    <div aria-hidden="true">
      {pieces.map(p => (
        <div
          key={p.id}
          style={
            {
              "--cx": `${p.dx}px`,
              "--cr": `${p.rot}deg`,
              "--piece": p.color,
              "--left": `${p.left}vw`,
              "--ms": `${p.ms}ms`,
              "--d": `${p.delay}ms`,
            } as CSSProperties
          }
          className="pointer-events-none fixed top-[-20px] left-(--left) z-40 h-3.5 w-[9px] rounded-[2px] bg-(--piece) animate-cc-confetti [animation-delay:var(--d)] [animation-duration:var(--ms)] [animation-fill-mode:both]"
        />
      ))}
    </div>
  );
}
