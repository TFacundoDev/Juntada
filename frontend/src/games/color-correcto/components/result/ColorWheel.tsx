import { useRef, type CSSProperties } from "react";
import clsx from "clsx";
import { hexToHsl } from "@juntada/color-correcto-scoring";
import { avatarColor } from "../../../../components/ui/Avatar";
import { useElementWidth } from "../../hooks/useElementWidth";
import { wheelPosition } from "../../utils/wheel";
import type { Guesser } from "../../utils/result";

// Rueda de fondo: el tono alrededor y la saturación hacia el borde (gris al centro).
const WHEEL_BG =
  "bg-[radial-gradient(circle,#808080_0%,rgba(128,128,128,0)_72%),conic-gradient(hsl(0,85%,55%),hsl(30,85%,55%),hsl(60,85%,55%),hsl(90,85%,55%),hsl(120,85%,55%),hsl(150,85%,55%),hsl(180,85%,55%),hsl(210,85%,55%),hsl(240,85%,55%),hsl(270,85%,55%),hsl(300,85%,55%),hsl(330,85%,55%),hsl(360,85%,55%))]";

interface ColorWheelProps {
  target: string;
  /** Del peor al mejor: el orden en que caen. */
  players: Guesser[];
  meId: string | null;
  showTarget: boolean;
  /** Cuántos ya cayeron. */
  dropped: number;
  animate: boolean;
  reduced: boolean;
  /** Con el visor activo: el elegido resalta y el resto se apaga. */
  focus: string | null;
}

/** Dónde cayó cada intento respecto del color real (tono = ángulo, saturación = distancia). */
export function ColorWheel({ target, players, meId, showTarget, dropped, animate, reduced, focus }: ColorWheelProps) {
  const ref = useRef<HTMLDivElement>(null);
  const size = useElementWidth(ref, 260);
  const [tx, ty] = wheelPosition(hexToHsl(target), size);
  const shown = players.slice(0, dropped);

  return (
    <div ref={ref} className="relative mx-auto mb-1.5 aspect-square w-[min(70vw,260px)] @min-cc-compu:w-[280px]">
      <div className={clsx("absolute inset-0 rounded-full opacity-35 shadow-[inset_0_0_0_1px_rgba(255,255,255,.15)]", WHEEL_BG)} />
      <svg className="absolute inset-0 size-full overflow-visible" aria-hidden="true">
        {shown.map(p => {
          const [x, y] = wheelPosition(hexToHsl(p.guess), size);
          const mine = p.id === meId;
          const len = Math.hypot(x - tx, y - ty);
          const focused = focus === p.id;
          return (
            <line
              key={p.id}
              x1={tx}
              y1={ty}
              x2={x}
              y2={y}
              style={{ "--len": len } as CSSProperties}
              strokeDasharray={mine ? len : "4 4"}
              className={clsx(
                "transition-[opacity,stroke,stroke-width] duration-250",
                focused ? "stroke-white stroke-[2.5]" : mine ? "stroke-white stroke-[2.5]" : "stroke-white/35 stroke-[1.5]",
                focus && !focused && "opacity-25",
                mine && animate && "animate-cc-line-draw motion-reduce:animate-none",
              )}
            />
          );
        })}
      </svg>
      {showTarget && (
        <div
          style={{ "--x": `${tx}px`, "--y": `${ty}px`, "--dot": target } as CSSProperties}
          className={clsx(
            "absolute top-(--y) left-(--x) -mt-[23px] -ml-[23px] size-[46px] rounded-full border-4 border-white bg-(--dot) shadow-[0_0_0_2px_rgba(0,0,0,.35),0_0_30px_rgba(255,255,255,.4)]",
            animate && "animate-cc-target-pop motion-reduce:animate-none",
          )}
        />
      )}
      {shown.map(p => {
        const [x, y] = wheelPosition(hexToHsl(p.guess), size);
        const focused = focus === p.id;
        return (
          <div
            key={p.id}
            style={
              {
                "--x": `${x}px`,
                "--y": `${y}px`,
                "--dot": p.guess,
                "--ring": avatarColor(p.name),
                "--dx": `${tx - x}px`,
                "--dy": `${ty - y}px`,
              } as CSSProperties
            }
            className={clsx(
              "absolute top-(--y) left-(--x) -mt-[15px] -ml-[15px] grid size-[30px] place-items-center rounded-full border-[3px] border-(--ring) bg-(--dot) text-[11px] font-extrabold text-white [text-shadow:0_1px_2px_rgba(0,0,0,.6)]",
              "transition-[opacity,transform,box-shadow] duration-250",
              animate && !reduced && "animate-cc-dot-drop",
              focus && (focused ? "z-[2] scale-125 shadow-[0_0_0_3px_#fff,0_6px_18px_rgba(0,0,0,.5)]" : "opacity-35"),
            )}
          >
            {p.name.charAt(0).toUpperCase()}
          </div>
        );
      })}
    </div>
  );
}
