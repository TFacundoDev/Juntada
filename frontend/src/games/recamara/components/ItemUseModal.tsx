import { useId, useState, type ReactNode } from "react";
import { ITEM_LABEL, type ItemKind, type Player } from "@juntada/recamara-engine";
import { useModalDialog } from "../../../hooks/ui/useModalDialog";

interface ItemUseModalProps {
  item: ItemKind;
  // Alive opponents of whoever is using the item — relevant for 🧤 (look at
  // a rival's items before picking exactly one to steal) and 🔒 (pick who
  // to cuff).
  opponents: Player[];
  onClose: () => void;
  onUseSimple: () => void;
  onSteal: (targetId: number, stolenItem: ItemKind) => void;
  onStealNoTarget: () => void;
  onCuff: (targetId: number) => void;
  onCuffNoTarget: () => void;
}

// Overlay + card shared by every step of the modal: dialog semantics, focus
// trap and Escape to close. `labelId` points at the step's description.
function ItemModalFrame({ onClose, labelId, children }: { onClose: () => void; labelId: string; children: ReactNode }) {
  const cardRef = useModalDialog<HTMLDivElement>(onClose);
  return (
    <div className="rec-overlay" onClick={onClose}>
      <div
        ref={cardRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        tabIndex={-1}
        className="rec-modal"
        onClick={e => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );
}

export function ItemUseModal({
  item,
  opponents,
  onClose,
  onUseSimple,
  onSteal,
  onStealNoTarget,
  onCuff,
  onCuffNoTarget,
}: ItemUseModalProps) {
  const [victimId, setVictimId] = useState<number | null>(null);
  const descId = useId();
  // A 🧤 can take anything but another 🧤 (see the engine's useItem).
  const stealable = (p: Player) => p.items.filter(it => it !== "🧤");
  const eligible = opponents.filter(p => stealable(p).length > 0);

  const frame = (desc: ReactNode, body: ReactNode) => (
    <ItemModalFrame onClose={onClose} labelId={descId}>
      <span className="rec-modal-icon" aria-hidden>
        {item}
      </span>
      <p id={descId} className="rec-modal-desc">
        {desc}
      </p>
      {body}
    </ItemModalFrame>
  );

  const cancelButton = (
    <button className="act" onClick={onClose}>
      Cancelar
    </button>
  );

  if (item === "🔒") {
    if (opponents.length === 0) {
      return frame(
        "No hay a quién esposar ahora mismo.",
        <div className="rec-modal-actions">
          <button className="act primary" onClick={onCuffNoTarget}>
            Usar igual
          </button>
          {cancelButton}
        </div>,
      );
    }
    return frame(
      <>{ITEM_LABEL[item]} Elegí a quién esposar:</>,
      <>
        <div className="rec-modal-list">
          {opponents.map(p => (
            <button key={p.id} className="rec-modal-list-item" onClick={() => onCuff(p.id)}>
              {p.name}
            </button>
          ))}
        </div>
        <div className="rec-modal-actions">{cancelButton}</div>
      </>,
    );
  }

  if (item !== "🧤") {
    return frame(
      ITEM_LABEL[item],
      <div className="rec-modal-actions">
        <button className="act primary" onClick={onUseSimple}>
          Usar
        </button>
        {cancelButton}
      </div>,
    );
  }

  if (eligible.length === 0) {
    return frame(
      "Nadie tiene ítems para robar ahora mismo.",
      <div className="rec-modal-actions">
        <button className="act primary" onClick={onStealNoTarget}>
          Usar igual
        </button>
        {cancelButton}
      </div>,
    );
  }

  const victim = victimId != null ? eligible.find(p => p.id === victimId) : undefined;

  if (!victim) {
    return frame(
      <>{ITEM_LABEL[item]} Elegí a quién robarle:</>,
      <>
        <div className="rec-modal-list">
          {eligible.map(p => (
            <button key={p.id} className="rec-modal-list-item" onClick={() => setVictimId(p.id)}>
              {p.name} <span className="mono">({stealable(p).length} ítems)</span>
            </button>
          ))}
        </div>
        <div className="rec-modal-actions">{cancelButton}</div>
      </>,
    );
  }

  return frame(
    <>
      Ítems de <b>{victim.name}</b> — elegí cuál robarle:
    </>,
    <>
      <div className="rec-modal-list">
        {stealable(victim).map((it, i) => (
          <button key={i} className="rec-modal-list-item" onClick={() => onSteal(victim.id, it)}>
            <span className="icon">{it}</span> {ITEM_LABEL[it]}
          </button>
        ))}
      </div>
      <div className="rec-modal-actions">
        <button className="act" onClick={() => setVictimId(null)}>
          ‹ Volver
        </button>
        {cancelButton}
      </div>
    </>,
  );
}
