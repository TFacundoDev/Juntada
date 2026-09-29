import { ShuffleIcon } from "../../../../components/ui/icons";

/** "Cambiar letra" del anfitrión: pastilla con el alto y la letra del `.icon-btn` de la referencia (34px, 13px bold). */
export function RerollButton({ onClick, disabled }: { onClick: () => void; disabled: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="inline-flex h-[34px] cursor-pointer items-center gap-2 rounded-full border border-play-card-border bg-play-card px-3 text-[13px] font-bold whitespace-nowrap text-play-ink disabled:cursor-default disabled:opacity-45"
    >
      <ShuffleIcon size={14} color="currentColor" />
      Cambiar letra
    </button>
  );
}
