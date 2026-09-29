import clsx from "clsx";

const WEIGHT = { bold: "font-bold", extrabold: "font-extrabold" } as const;

/**
 * Botón principal de los juegos rediseñados sobre sus referencias v2
 * (`.primary`): ancho completo, degradé violeta de la paleta compartida
 * (play-*). Rayado lo usa en 800 y Tutifruti en 700, cada uno como su
 * referencia.
 */
export function PrimaryButton({
  children,
  onClick,
  disabled = false,
  weight = "extrabold",
  className,
}: {
  children: string;
  onClick: () => void;
  disabled?: boolean;
  weight?: keyof typeof WEIGHT;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={clsx(
        "w-full cursor-pointer rounded-[14px] border-0 p-3.5 font-figtree text-base text-white disabled:cursor-default disabled:opacity-45",
        "bg-linear-[135deg] from-play-accent to-play-accent-deep shadow-[0_10px_26px_-8px] shadow-play-accent/70",
        WEIGHT[weight],
        className,
      )}
    >
      {children}
    </button>
  );
}
