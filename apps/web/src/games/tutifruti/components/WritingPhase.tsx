import { useCallback, useEffect, useMemo, useRef } from "react";
import { useResizesContentViewport } from "../../../components/game-kit/hooks/useResizesContentViewport";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import type { RoundViewProps } from "../../gameTypes";
import type { TutifrutiRoundState, TutifrutiPrivateRole } from "../types/roundView";
import { useAnswerSubmission } from "../hooks/useAnswerSubmission";
import { useTutifrutiSfxContext } from "../hooks/tutifrutiSfxContext";
import { filledCount, isRivalDone } from "../utils/writing";
import { CONTAINER_COMPU_PX } from "../utils/breakpoints";
import { RoundBadge } from "./RoundBadge";
import { WritingHeader } from "./writing/WritingHeader";
import { RivalsList } from "./writing/RivalsList";
import { playingPlayers } from "../utils/tiebreak";
import { CategoryField } from "./writing/CategoryField";
import { BastaBar } from "./writing/BastaBar";

// Sonido de tecla como mucho una vez cada 60ms, aunque se tipee más rápido.
const KEY_SOUND_GAP_MS = 60;

// ── WRITING: fill in categories against the clock or until "basta" ──
export function WritingPhase({
  room,
  me,
  myPlayer,
  myRole,
  send,
}: Pick<RoundViewProps, "room" | "me" | "myPlayer" | "myRole" | "isHost" | "send">) {
  useResizesContentViewport();
  const round = room.round as TutifrutiRoundState;
  const role = myRole as TutifrutiPrivateRole | null;
  const sfx = useTutifrutiSfxContext();
  const reduced = usePrefersReducedMotion();
  const writing = room.phase === "writing";
  const { values, onChange, flushPending } = useAnswerSubmission({ letter: round.letter, initial: role?.myAnswers, writing, send });

  const categoryIds = useMemo(() => round.categories.map(c => c.id), [round.categories]);
  const total = categoryIds.length;
  const filled = filledCount(values, categoryIds);
  // Only "Ya terminé" (timer mode) locks answers while writing; once the
  // round leaves writing everything locks.
  const locked = !writing || !!myPlayer?.ready;
  // En un desempate solo cuentan (y se muestran como rivales) quienes lo juegan.
  const playing = useMemo(() => playingPlayers(room.players, round), [room.players, round]);
  const onlinePlayers = playing.filter(p => p.online);
  const readyCount = onlinePlayers.filter(p => p.ready).length;

  // Recalculado en cada broadcast (progreso de cada rival).
  const rivals = useMemo(
    () =>
      playing
        .filter(p => p.id !== me?.playerId)
        .map(p => {
          const progress = round.progressByPlayer?.[p.id] ?? 0;
          return { id: p.id, name: p.name, progress, done: isRivalDone(progress, total, p.ready, round.endMode) };
        }),
    [playing, me?.playerId, round.progressByPlayer, total, round.endMode],
  );

  const callBasta = useCallback(() => {
    flushPending();
    send({ type: "call_basta" });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [send]);
  const markDone = () => {
    flushPending();
    send({ type: "player_ready" });
  };

  // Ctrl/Cmd + Enter canta ¡Basta! si ya se puede.
  const canBasta = writing && round.endMode === "basta" && filled >= total;
  useEffect(() => {
    if (!canBasta) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
        e.preventDefault();
        callBasta();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [canBasta, callBasta]);

  const inputs = useRef<(HTMLInputElement | null)[]>([]);
  const rootRef = useRef<HTMLDivElement>(null);
  // Con mouse (compu), foco directo en la primera categoría.
  useEffect(() => {
    const id = setTimeout(() => {
      if (window.matchMedia?.("(pointer: fine)").matches) inputs.current[0]?.focus({ preventScroll: true });
    }, 400);
    return () => clearTimeout(id);
  }, []);
  // Al terminar la escritura, nadie queda tipeando en un campo bloqueado.
  useEffect(() => {
    if (!writing) inputs.current.forEach(i => i?.blur());
  }, [writing]);

  const lastKey = useRef(0);
  const onType = () => {
    const now = performance.now();
    if (now - lastKey.current > KEY_SOUND_GAP_MS) {
      sfx.play("key");
      lastKey.current = now;
    }
  };
  // En celular la tarjeta enfocada queda visible por encima del teclado y de la barra.
  const onFocusCard = (card: HTMLElement) => {
    // Con barra lateral (compu) no hay teclado en pantalla que esquivar.
    if ((rootRef.current?.getBoundingClientRect().width ?? 0) >= CONTAINER_COMPU_PX) return;
    setTimeout(() => card.scrollIntoView?.({ block: "center", behavior: reduced ? "auto" : "smooth" }), 250);
  };

  return (
    <div ref={rootRef} className="flex min-h-[calc(100dvh-140px)] flex-col">
      <RoundBadge round={round} />
      <div className="flex flex-[1_0_auto] flex-col gap-3 @min-tf-compu:grid @min-tf-compu:grid-cols-[300px_minmax(0,1fr)] @min-tf-compu:items-start @min-tf-compu:gap-[22px]">
        <aside className="contents @min-tf-compu:sticky @min-tf-compu:top-[var(--jt-content-pad-top)] @min-tf-compu:flex @min-tf-compu:flex-col @min-tf-compu:gap-3.5 @min-tf-compu:rounded-[20px] @min-tf-compu:border @min-tf-compu:border-play-card-border @min-tf-compu:bg-play-surface @min-tf-compu:p-[18px]">
          <WritingHeader
            letter={round.letter}
            categoryCount={total}
            endMode={round.endMode}
            timerEnd={round.endMode === "timer" ? round.timerEnd : null}
            totalSeconds={Number((room.config as { roundTime?: number }).roundTime) || 90}
          />
          <RivalsList rivals={rivals} total={total} />
          <BastaBar
            endMode={round.endMode}
            filled={filled}
            total={total}
            iAmDone={!!myPlayer?.ready}
            readyCount={readyCount}
            onlineCount={onlinePlayers.length}
            onBasta={callBasta}
            onDone={markDone}
          />
        </aside>
        <div className="grid grid-cols-1 gap-[9px] @min-tf-compu:gap-3">
          {round.categories.map((cat, i) => (
            <CategoryField
              key={cat.id}
              category={cat}
              letter={round.letter}
              value={values[cat.id] || ""}
              locked={locked}
              inputRef={el => {
                inputs.current[i] = el;
              }}
              onChange={word => onChange(cat.id, word)}
              onEnter={() => {
                const next = inputs.current[i + 1];
                if (next) next.focus();
                else inputs.current[i]?.blur();
              }}
              onType={onType}
              onFocus={onFocusCard}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
