import clsx from "clsx";
import { T } from "../../theme/styles/classes";

interface ModePickerProps {
  onSelectMulti: () => void;
  onSelectLocal: () => void;
}

// SVGs en línea (Feather-style, trazo blanco) en vez de emoji — mismo
// criterio que los íconos del navbar en AppHeader.tsx.
const rowIconProps = {
  width: 22,
  height: 22,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "#fff",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true,
};

function PlusIcon() {
  return (
    <svg {...rowIconProps}>
      <line x1="12" y1="5" x2="12" y2="19" />
      <line x1="5" y1="12" x2="19" y2="12" />
    </svg>
  );
}

function SearchIcon() {
  return (
    <svg {...rowIconProps}>
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

function PhoneIcon() {
  return (
    <svg {...rowIconProps}>
      <rect x="6" y="2" width="12" height="20" rx="2.5" />
      <line x1="11" y1="18.5" x2="13" y2="18.5" />
    </svg>
  );
}

// Toma el color del texto "Elegir" que la rodea (text-jt-accent-strong).
function ChevronRightIcon() {
  return (
    <svg
      aria-hidden
      className="transition-transform duration-150 ease-[ease] group-hover:translate-x-[3px]"
      width={18}
      height={18}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="9 18 15 12 9 6" />
    </svg>
  );
}

// Cards verticales (ícono arriba, centrado) en vez de filas horizontales —
// se leen mejor como una grilla de opciones que como una lista, y el ícono
// grande con su glow de acento (mismo criterio que el chip de logo del
// navbar in-game, AppHeader.tsx) les da presencia propia. El movimiento va
// por `transform` (no por las utilidades translate/scale de Tailwind, que
// usan otras propiedades) para que la transición de abajo lo anime.
const CARD_BASE = "flex flex-col items-center gap-3.5 rounded-[20px] border border-jt-card-border bg-jt-card-bg px-5 pb-6 pt-7 text-center";

const CARD_INTERACTIVE = clsx(
  CARD_BASE,
  "group w-full cursor-pointer",
  "[transition:transform_320ms_cubic-bezier(0.22,1,0.36,1),box-shadow_320ms_cubic-bezier(0.22,1,0.36,1),border-color_320ms_cubic-bezier(0.22,1,0.36,1),background_0.15s_ease]",
  "hover:[transform:translateY(-4px)] hover:border-jt-accent-border-soft hover:bg-jt-accent-soft hover:shadow-[0_24px_60px_-22px_color-mix(in_srgb,var(--jt-accent)_55%,transparent)]",
  "active:[transform:translateY(-1px)_scale(0.98)]",
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-jt-accent-strong",
);

// Card mostrada pero todavía no disponible (ej. "Unirme a una partida
// online", en desarrollo) — se ve, pero no reacciona ni parece clickeable.
const CARD_DISABLED = clsx(CARD_BASE, "cursor-default opacity-55");

const CARD_CTA = "mt-auto inline-flex items-center gap-1 pt-1 text-xs font-bold text-jt-accent-strong";

/**
 * Blobs animados de fondo del paso "elegí cómo jugar" — separados de
 * `ModePicker` (no anidados dentro suyo) por el mismo motivo que
 * `HeroBackdrop` en Hero.tsx: `ModePicker` vive dentro del `<ScreenFade>` de
 * App.tsx, que anima con `transform` los primeros 0.32s de cada pantalla, y
 * eso atrapa cualquier `position: fixed` de acá adentro (lo mal ubica un
 * instante, y lo hace "saltar" de golpe cuando la animación termina). Ver el
 * comentario completo en Hero.tsx.
 */
export function ModePickerBackdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10">
      <div className="jt-animate-drift absolute bottom-[-10%] left-[8%] h-[30vw] max-h-[360px] min-h-[180px] w-[30vw] max-w-[360px] min-w-[180px] rounded-full bg-[color-mix(in_srgb,var(--jt-accent)_22%,transparent)] blur-[90px]" />
      <div className="jt-animate-drift absolute bottom-[5%] right-[10%] h-[26vw] max-h-[320px] min-h-[160px] w-[26vw] max-w-[320px] min-w-[160px] rounded-full bg-[color-mix(in_srgb,#1d9e75_18%,transparent)] blur-[100px] [animation-delay:-6s]" />
    </div>
  );
}

/**
 * "Paso 2" — se muestra una vez elegido un juego pero antes de elegir un
 * modo, solo para los juegos que realmente soportan ambos (ver el gate
 * `!localOnly` de App.tsx). Usa los colores/variables del tema activo (ver
 * `useGameTheme`) cuando lo hay, y los de la app por defecto si no — nunca
 * colores fijos de un juego en particular. Su fondo animado vive en
 * `ModePickerBackdrop` de acá arriba, renderizado aparte por App.tsx.
 *
 * Las cards elegibles son `<button>` (foco y Enter/Espacio nativos), así que
 * adentro solo llevan `<span>`: un `<button>` no puede contener `<div>`/`<p>`.
 *
 * "Unirme a una partida online" se muestra pero deshabilitada (todavía en
 * desarrollo): entrar a una sala pública sin código propio no está
 * implementado del lado del servidor todavía — `onSelectMulti` hoy solo
 * cubre crear una sala y compartir el código.
 */
export function ModePicker({ onSelectMulti, onSelectLocal }: ModePickerProps) {
  return (
    <div className="relative pb-3 pt-6">
      <div className="mb-9 text-center">
        <h2 className={clsx(T.title, "origin-center scale-y-[1.12] text-[22px] uppercase tracking-[-0.01em]")}>¿Cómo querés jugar?</h2>
        <p className="mt-3 text-[13px] leading-[1.5] text-jt-muted-text">
          Online para jugar cada uno desde su celular, o local con un solo dispositivo entre todos.
        </p>
      </div>

      {/* Una columna en mobile; 3 columnas parejas en pantallas más anchas en
          vez de una sola columna angosta nadando en espacio vacío. */}
      <div className="grid grid-cols-1 gap-3.5 min-[720px]:grid-cols-3 min-[720px]:gap-[18px]">
        <button type="button" className={CARD_INTERACTIVE} onClick={onSelectMulti}>
          <span className={clsx(T.modeIconBadge, "bg-jt-accent")}>
            <PlusIcon />
          </span>
          <span className="block">
            <span className={clsx(T.modeRowTitle, "block text-[15px]")}>Jugar online con amigos</span>
            <span className={clsx(T.modeRowSubtitle, "block")}>Creá una sala o unite con un código, cada uno desde su celular</span>
          </span>
          <span className={CARD_CTA}>
            Elegir
            <ChevronRightIcon />
          </span>
        </button>

        <div className={CARD_DISABLED} aria-disabled="true" title="Todavía en desarrollo">
          <div className={clsx(T.modeIconBadge, "bg-jt-muted shadow-none")}>
            <SearchIcon />
          </div>
          <div>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <p className={clsx(T.modeRowTitle, "m-0 text-[15px]")}>Unirme a una partida online</p>
              <span className="shrink-0 rounded-full border border-jt-card-border bg-white/[0.06] px-2 py-0.5 text-[10px] font-bold text-jt-muted-text">
                En desarrollo
              </span>
            </div>
            <p className={clsx(T.modeRowSubtitle, "mt-1.5")}>Entrá a una sala pública con otros jugadores</p>
          </div>
        </div>

        <button type="button" className={CARD_INTERACTIVE} onClick={onSelectLocal}>
          <span className={clsx(T.modeIconBadge, "bg-jt-accent")}>
            <PhoneIcon />
          </span>
          <span className="block">
            <span className={clsx(T.modeRowTitle, "block text-[15px]")}>Jugar en persona</span>
            <span className={clsx(T.modeRowSubtitle, "block")}>Un solo dispositivo para todo el grupo, se pasa por turnos</span>
          </span>
          <span className={CARD_CTA}>
            Elegir
            <ChevronRightIcon />
          </span>
        </button>
      </div>
    </div>
  );
}
