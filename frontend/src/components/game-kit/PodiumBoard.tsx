import clsx from "clsx";
import type { CSSProperties } from "react";
import { Avatar } from "../ui/Avatar";
import { T } from "../../theme/styles/classes";

// Shared by every game's final-results screen (moved here from
// rayado-libre, where it started — see games/rayado-libre/README.md /
// components/README.md for the "2+ real games" bar this cleared). Takes a
// plain list of entries instead of a Room/LocalPlayer[] shape, same
// reasoning as Scoreboard: it shouldn't need to know which mode/game is
// rendering it.
export interface ScoreboardEntry {
  id: string | number;
  name: string;
  score: number;
  // Shows a small "+N" to the left of the total — how much this player
  // gained just this turn, not their overall standing. Omitted (or 0) shows
  // nothing extra. Unused by PodiumBoard itself (final standings show only
  // the total) but kept on the shared type since Scoreboard's rows do use it.
  roundPoints?: number;
  isMe?: boolean;
  // Ganó el desempate de una ronda extra: queda por encima de quienes
  // empataron con él en puntaje y muestra una leyenda.
  tiebreakWin?: boolean;
}

/** Orden del podio: por puntaje y, entre empatados, primero quien ganó el desempate. */
export function rankEntries<T extends ScoreboardEntry>(entries: readonly T[]): T[] {
  return [...entries].sort((a, b) => b.score - a.score || Number(Boolean(b.tiebreakWin)) - Number(Boolean(a.tiebreakWin)));
}

// Oro/plata/bronce por defecto — coincide con el 🥇🥈🥉 que ya usan varias
// pantallas de "fin de partida". Un juego con identidad visual propia (ej.
// rayado-libre, con su propio arcoíris) puede pasar su propia terna vía
// `colors` en vez de quedarse con esta.
const DEFAULT_COLORS: [string, string, string] = ["#E2C44A", "#C0C0C0", "#CD7F32"];
// Clases literales por puesto (Tailwind no genera clases armadas en runtime):
// alto de la barra en mobile / desktop y el escalón de la animación de subida.
const BAR_SIZE = ["h-[104px] lg:h-[145px]", "h-[76px] lg:h-[106px]", "h-[56px] lg:h-[78px]"];
const BAR_DELAY = ["[animation-delay:0s]", "[animation-delay:0.08s]", "[animation-delay:0.16s]"];
// Orden visual clásico de podio (2°-1°-3°), no el orden de ranking.
const PODIUM_SLOTS = [1, 0, 2];
// La terna llega por prop en runtime: se publica como variables CSS en el
// contenedor y las clases (literales, para que Tailwind las genere) la leen.
const BAR_BG = [
  "bg-[linear-gradient(180deg,var(--podium-1),color-mix(in_srgb,var(--podium-1)_70%,black))]",
  "bg-[linear-gradient(180deg,var(--podium-2),color-mix(in_srgb,var(--podium-2)_70%,black))]",
  "bg-[linear-gradient(180deg,var(--podium-3),color-mix(in_srgb,var(--podium-3)_70%,black))]",
];
const SCORE_TEXT = ["text-[var(--podium-1)]", "text-[var(--podium-2)]", "text-[var(--podium-3)]"];
// Puntitos decorativos alrededor del podio: color de la terna y posición fija.
const CONFETTI = [
  "bg-[var(--podium-1)] left-[8%] top-[4%]",
  "bg-[var(--podium-2)] left-[88%] top-[10%]",
  "bg-[var(--podium-3)] left-[20%] top-[70%]",
  "bg-[var(--podium-2)] left-[78%] top-[2%]",
  "bg-[var(--podium-1)] left-[50%] top-0",
];

/**
 * Tratamiento especial para el cierre de partida: el podio con los primeros
 * 3 puestos (barras con alturas/colores por puesto + confetti + animación
 * de "subida"), más una card "Resto de la tabla" para el resto — en vez del
 * listado plano que alcanza para una ronda intermedia (ver `Scoreboard`,
 * juego por juego, sigue siendo su propia pieza para eso).
 */
export function PodiumBoard({ entries, colors = DEFAULT_COLORS }: { entries: ScoreboardEntry[]; colors?: [string, string, string] }) {
  const ranked = rankEntries(entries);
  const top3 = ranked.slice(0, 3);
  const rest = ranked.slice(3);
  // Único estilo inline: la terna como variables CSS (un valor de runtime que
  // Tailwind no puede generar); todo lo demás son clases.
  const palette = { "--podium-1": colors[0], "--podium-2": colors[1], "--podium-3": colors[2] } as CSSProperties;

  return (
    <div className="relative" style={palette} data-testid="podium">
      {CONFETTI.map((cls, i) => (
        <span key={i} aria-hidden="true" className={clsx("absolute size-[7px] rounded-full opacity-85", cls)} />
      ))}
      <div className="relative flex items-end justify-center gap-3.5 px-2.5 pt-7 pb-4 lg:gap-6 lg:pt-10 lg:pb-6">
        {PODIUM_SLOTS.map(rank => {
          const entry = top3[rank];
          if (!entry) return null;
          return (
            <div key={entry.id} className="flex flex-col items-center gap-2">
              <Avatar name={entry.name} size={36} />
              {/* Se corta el nombre, no el "(vos)": en celular la marca va en su propia línea
                  (en una sola no entraban los dos), en escritorio al lado del nombre. */}
              <p className="m-0 flex max-w-[100px] flex-col items-center text-center text-xs font-bold whitespace-nowrap lg:max-w-[150px] lg:flex-row lg:text-sm">
                <span className="max-w-full min-w-0 truncate">{entry.name}</span>
                {entry.isMe && <span className="shrink-0 lg:ml-1">(vos)</span>}
              </p>
              <div
                className={clsx(
                  "flex min-h-[56px] w-[84px] items-start justify-center rounded-t-xl rounded-b-sm pt-2 text-xl font-extrabold text-white shadow-[0_10px_24px_-10px_rgba(0,0,0,0.5)] lg:min-h-[75px] lg:w-[110px] lg:text-2xl motion-safe:animate-[gk-podium-rise_0.5s_cubic-bezier(0.22,1,0.36,1)_both]",
                  BAR_SIZE[rank],
                  BAR_DELAY[rank],
                  BAR_BG[rank],
                )}
              >
                {rank + 1}
              </div>
              <p className={clsx("m-0 text-xs font-extrabold lg:text-sm", SCORE_TEXT[rank])}>{entry.score} pts</p>
              {entry.tiebreakWin && <p className="m-0 text-[10px] font-bold text-play-muted lg:text-xs">Ganó el desempate</p>}
            </div>
          );
        })}
      </div>

      {rest.length > 0 && (
        <div className={clsx(T.card, "mt-5")}>
          <span className={T.label}>Resto de la tabla</span>
          {rest.map((e, i) => (
            <div key={e.id} className="flex items-center gap-2 py-[5px]">
              <span className="w-4 text-xs font-extrabold text-[#6b6490]">{i + 4}</span>
              <Avatar name={e.name} size={22} />
              <span className="flex-1 text-xs font-bold">
                {e.name}
                {e.isMe && " (vos)"}
              </span>
              <span className="text-xs font-extrabold text-[#5DCAA5]">{e.score} pts</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
