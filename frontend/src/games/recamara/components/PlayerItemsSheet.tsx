import { useId } from "react";
import { ITEM_LABEL, type ItemKind, type Player } from "@juntada/recamara-engine";
import { useModalDialog } from "../../../hooks/ui/useModalDialog";

interface PlayerItemsSheetProps {
  player: Player;
  // Only the player whose turn it is can actually use an item — everyone
  // else (including peeking at your own items mid-opponent's-turn) gets a
  // read-only look, per "presionando cada jugador podamos ver los items".
  interactive: boolean;
  // Per item, on top of `interactive`: see ItemTray's isUsable.
  isUsable?: (item: ItemKind) => boolean;
  onUseItem?: (item: ItemKind) => void;
  onClose: () => void;
}

export function PlayerItemsSheet({ player, interactive, isUsable = () => true, onUseItem, onClose }: PlayerItemsSheetProps) {
  const sheetRef = useModalDialog<HTMLDivElement>(onClose);
  const titleId = useId();
  return (
    <div className="rec-overlay rec-overlay-sheet" onClick={onClose}>
      <div
        ref={sheetRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="rec-sheet"
        onClick={e => e.stopPropagation()}
      >
        <div className="rec-sheet-head">
          <b id={titleId}>{player.name}</b>
          <button className="icon-btn" onClick={onClose} title="Cerrar" aria-label="Cerrar">
            ✕
          </button>
        </div>
        {player.items.length === 0 ? (
          <p className="rec-sheet-empty">No tiene ítems.</p>
        ) : (
          <div className="rec-sheet-grid">
            {player.items.map((item, i) => {
              const usable = interactive && isUsable(item);
              return (
                <button
                  key={i}
                  type="button"
                  className={`rec-sheet-item${usable ? " usable" : ""}`}
                  onClick={() => usable && onUseItem?.(item)}
                  disabled={!usable}
                >
                  <span className="icon">{item}</span>
                  <span className="label">{ITEM_LABEL[item]}</span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
