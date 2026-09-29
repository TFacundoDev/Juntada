import clsx from "clsx";
import type { TutifrutiCategory } from "../types/roundView";

/** Categoría activable (config online y modo local); con `onRemove`, además se puede quitar (las propias). */
export function CategoryChip({
  cat,
  active,
  onToggle,
  onRemove,
}: {
  cat: TutifrutiCategory;
  active: boolean;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  return (
    <div
      className={clsx(
        "jt-btn-anim flex items-center rounded-full border transition-all duration-150",
        active
          ? "border-jt-accent-border-soft bg-linear-135/srgb from-jt-accent to-jt-accent-strong shadow-[0_3px_14px_var(--color-jt-accent-border-soft)]"
          : "border-white/[0.12] bg-white/[0.04]",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={active}
        className={clsx(
          "flex cursor-pointer items-center gap-[7px] border-0 bg-transparent py-2.5 font-[inherit] text-[13px] font-bold",
          onRemove ? "pr-1.5 pl-4" : "px-4",
          active ? "text-white" : "text-jt-muted-text",
        )}
      >
        {cat.icon && <span>{cat.icon}</span>}
        <span>{cat.label}</span>
      </button>
      {onRemove && (
        <button
          type="button"
          onClick={onRemove}
          aria-label={`Quitar ${cat.label}`}
          className={clsx(
            "cursor-pointer border-0 bg-transparent py-2.5 pr-3.5 pl-1 font-[inherit] text-[15px] font-bold",
            active ? "text-white/70" : "text-[#6b6490]",
          )}
        >
          ×
        </button>
      )}
    </div>
  );
}
