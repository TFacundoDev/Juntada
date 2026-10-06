import { DialogFrame } from "../dialogs/DialogFrame";
import { CloseIcon } from "../ui/icons";

interface GameRulesProps {
  rules?: string[];
  onClose: () => void;
}

function BookIcon() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
      <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
    </svg>
  );
}

/**
 * Renderiza el campo `rules` de un juego (ver `games/registry.ts`) — un
 * array plano de strings, un párrafo por entrada, donde una entrada que
 * empieza con "- " se suma a la tanda anterior de bullets dentro de un
 * `<ul>`. No hace falta un parser de markdown para algo tan simple, y cada
 * juego solo escribe oraciones planas.
 *
 * Cada párrafo suelto se muestra como un paso numerado
 * en vez de solo texto plano seguido — le da a la lista de reglas la misma
 * sensación de "guía paso a paso" que ya tienen los onboardings del resto
 * de la app, en vez de un bloque de texto sin jerarquía.
 *
 * Se muestra como diálogo modal (mismo `DialogFrame` que `ConfirmDialog`/
 * `QRDialog`) en vez de un bloque más dentro de la página — antes quedaba
 * intercalado entre el header y el juego en curso, empujando todo hacia
 * abajo y mezclándose visualmente con la partida en pantalla.
 */
export function GameRules({ rules, onClose }: GameRulesProps) {
  if (!rules || rules.length === 0) return null;

  const blocks: (string | string[])[] = [];
  for (const line of rules) {
    if (line.startsWith("- ")) {
      const last = blocks[blocks.length - 1];
      if (Array.isArray(last)) last.push(line.slice(2));
      else blocks.push([line.slice(2)]);
    } else {
      blocks.push(line);
    }
  }

  let stepNumber = 0;

  return (
    <DialogFrame
      onClose={onClose}
      maxWidth={420}
      // `.jt-card-glow` fija overflow: hidden en una hoja sin capa, que le gana a
      // una utilidad: de ahí el `!` en el scroll vertical.
      cardClassName="jt-card-glow max-h-[80vh] overflow-y-auto! [--jt-glow-color:color-mix(in_srgb,var(--jt-accent,#7f77dd)_26%,transparent)] [--jt-glow-height:220px]"
      textAlign="left"
    >
      <div className="relative mb-4 flex items-center gap-3">
        <div className="flex size-[38px] shrink-0 items-center justify-center rounded-xl bg-[linear-gradient(135deg,var(--jt-accent-strong,#afa9ec),var(--jt-accent,#7f77dd))] shadow-[0_10px_22px_-10px_color-mix(in_srgb,var(--jt-accent,#7f77dd)_65%,transparent)]">
          <BookIcon />
        </div>
        <h2 className="flex-1 text-[18px] font-extrabold tracking-[-0.01em] text-white">Cómo se juega</h2>
        <button onClick={onClose} aria-label="Cerrar" className="jt-close-chip">
          <CloseIcon size={14} />
        </button>
      </div>
      {blocks.map((block, i) =>
        Array.isArray(block) ? (
          <ul key={i} className="mb-3.5 flex list-none flex-col gap-1.5 pl-[34px]">
            {block.map((item, j) => (
              <li
                key={j}
                className="relative pl-4 text-[13px] leading-[1.45] text-jt-muted-text before:absolute before:top-[7px] before:left-0 before:size-1.5 before:rounded-full before:bg-jt-accent-strong before:content-['']"
              >
                {item}
              </li>
            ))}
          </ul>
        ) : (
          <div key={i} className="relative mb-3.5 flex gap-3">
            <span className="flex size-[22px] shrink-0 items-center justify-center rounded-full border border-jt-accent-border bg-jt-accent-soft text-[11px] font-extrabold text-jt-accent-strong">
              {++stepNumber}
            </span>
            <p className="flex-1 pt-0.5 text-[13.5px] leading-normal text-jt-text">{block}</p>
          </div>
        ),
      )}
    </DialogFrame>
  );
}
