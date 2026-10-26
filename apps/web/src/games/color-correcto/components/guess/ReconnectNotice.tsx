import { useMemo } from "react";
import type { Player } from "@juntada/shared-types";

/**
 * Aviso de quiénes se desconectaron en plena elección, con el escape del
 * anfitrión para terminar la ronda con los intentos ya enviados.
 */
export function ReconnectNotice({ players, isHost, onForceFinish }: { players: Player[]; isHost: boolean; onForceFinish: () => void }) {
  const offline = useMemo(() => players.filter(p => !p.online), [players]);
  if (offline.length === 0) return null;
  return (
    <div className="mt-3 rounded-[18px] border border-white/14 bg-cc-panel p-3.5 text-white backdrop-blur-[18px] backdrop-saturate-[1.2]">
      <p className="m-0 text-[13px] font-bold text-play-warn">
        Esperando a que se reconecte{offline.length === 1 ? "" : "n"}: {offline.map(p => p.name).join(", ")}
      </p>
      {isHost && (
        <button
          type="button"
          onClick={onForceFinish}
          className="mt-2.5 w-full cursor-pointer rounded-xl border border-white/20 bg-white/8 p-2.5 text-sm font-bold text-white"
        >
          Terminar la ronda con los intentos ya enviados
        </button>
      )}
    </div>
  );
}
