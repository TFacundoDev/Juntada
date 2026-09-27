import { useState, useEffect, useId, useRef } from "react";
import clsx from "clsx";
import { T } from "../../../theme/styles/classes";
import { Btn } from "../../../components/ui/Btn";
import { StickyActionBar } from "../../../components/setup/StickyActionBar";
import { useCountdownSeconds } from "../../../components/game-kit/hooks/useCountdownSeconds";
import type { RoundViewProps } from "../../gameTypes";
import type { TutifrutiRoundState, TutifrutiPrivateRole } from "../types/roundView";
import { RoundBadge } from "./RoundBadge";
import { LetterReveal } from "./LetterReveal";
import { TimerBadge } from "./TimerBadge";
import { staggerClass } from "../utils/staggerClass";
import { STICKY_BAR_CLEARANCE_CLASS } from "../utils/stickyBarClearance";

// ── WRITING: fill in categories against the clock or until "basta" ──
export function WritingPhase({
  room,
  myPlayer,
  myRole,
  send,
}: Pick<RoundViewProps, "room" | "me" | "myPlayer" | "myRole" | "isHost" | "send">) {
  const round = room.round as TutifrutiRoundState;
  const role = myRole as TutifrutiPrivateRole | null;
  const timerEnd = round.endMode === "timer" ? round.timerEnd : null;
  const { secs } = useCountdownSeconds(timerEnd);
  const timeLeft = timerEnd ? secs : null;
  const inputIdPrefix = useId();
  // Only "Ya terminé" (timer mode) locks answers — basta mode has no
  // individual confirm step, everyone keeps typing until someone calls
  // "¡BASTA!" for the whole table.
  const locked = !!myPlayer?.ready;
  const [values, setValues] = useState<Record<string, string>>(() => role?.myAnswers || {});
  // Keyed per category — a single shared timer/pending-value would let
  // typing in category B cancel category A's still-pending debounce (via
  // the old clearTimeout) without ever resending it, silently dropping A's
  // answer the moment you moved on to fill in something else, well before
  // ever touching "Ya terminé".
  const debounceRefs = useRef<Record<string, ReturnType<typeof setTimeout>>>({});
  // Tracks whatever hasn't been sent yet per category, so "Ya terminé" can
  // flush it immediately instead of leaving the last word(s) typed
  // unsubmitted — the backend rejects any submit_answers once ready is set
  // (see engine.ts), so without this the last category typed right before
  // confirming would silently score 0 with no feedback that it never saved.
  const pendingRef = useRef<Record<string, string>>({});
  const letterRef = useRef(round.letter);
  const onlinePlayers = room.players.filter(p => p.online);
  const readyCount = onlinePlayers.filter(p => p.ready).length;

  useEffect(() => {
    if (letterRef.current !== round.letter) {
      letterRef.current = round.letter;
      setValues(role?.myAnswers || {});
      // A new round means whatever was still pending from the previous
      // letter is moot — its categories don't even exist anymore.
      Object.values(debounceRefs.current).forEach(clearTimeout);
      debounceRefs.current = {};
      pendingRef.current = {};
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [round.letter]);

  const onChange = (catId: string, word: string) => {
    const next = { ...values, [catId]: word };
    setValues(next);
    pendingRef.current[catId] = word;
    if (debounceRefs.current[catId]) clearTimeout(debounceRefs.current[catId]);
    debounceRefs.current[catId] = setTimeout(() => {
      send({ type: "submit_answers", answers: { [catId]: word } });
      delete pendingRef.current[catId];
      delete debounceRefs.current[catId];
    }, 400);
  };

  // Skips the debounce and sends whatever's still pending right now (every
  // category with an in-flight edit, not just the last one touched),
  // instead of letting "Ya terminé" race it (see player_ready's onClick).
  const flushPending = () => {
    Object.values(debounceRefs.current).forEach(clearTimeout);
    debounceRefs.current = {};
    if (Object.keys(pendingRef.current).length > 0) {
      send({ type: "submit_answers", answers: { ...pendingRef.current } });
      pendingRef.current = {};
    }
  };

  useEffect(() => () => flushPending(), []);

  return (
    <div className={STICKY_BAR_CLEARANCE_CLASS}>
      <RoundBadge round={round} />
      <LetterReveal letter={round.letter} label="Letra" size="sm" />
      {round.endMode === "timer" && timeLeft != null && <TimerBadge label="Tiempo restante" timeLeft={timeLeft} />}
      <div className={T.card}>
        <span className={T.label}>Completá con la letra "{round.letter}"</span>
        {/* Siempre apiladas, una debajo de otra (no en columnas): se prefiere
            completar de arriba hacia abajo en un único orden. */}
        <div className="[&>*+*]:mt-3.5 [&>*+*]:border-t [&>*+*]:border-jt-row-border [&>*+*]:pt-3.5">
          {round.categories.map((cat, i) => (
            <div key={cat.id} className={staggerClass(i)}>
              <label htmlFor={`${inputIdPrefix}-${cat.id}`} className="mb-1 block text-xs text-jt-muted-text">
                {cat.icon ? `${cat.icon} ` : ""}
                {cat.label}
              </label>
              <input
                id={`${inputIdPrefix}-${cat.id}`}
                className={clsx(T.input, locked ? "opacity-50" : "opacity-100")}
                value={values[cat.id] || ""}
                onChange={e => onChange(cat.id, e.target.value)}
                placeholder={`${round.letter}...`}
                disabled={locked}
              />
            </div>
          ))}
        </div>
      </div>
      {round.endMode === "basta" && (
        <StickyActionBar>
          <Btn
            variant="danger"
            // Late y se sacude; se pausa al pasar el cursor para que se vea el
            // lift de .jt-btn-anim (las dos animaciones pelean por transform).
            className="jt-btn-anim animate-tf-basta hover:[animation-play-state:paused] active:[animation-play-state:paused] motion-reduce:animate-none"
            onClick={() => {
              flushPending();
              send({ type: "call_basta" });
            }}
          >
            ¡BASTA!
          </Btn>
        </StickyActionBar>
      )}
      {round.endMode === "timer" && (
        <StickyActionBar>
          {myPlayer?.ready ? (
            <div className={clsx(T.card, "text-center")}>
              <p className="m-0 text-play-mint">Marcaste que ya terminaste — esperando a los demás</p>
            </div>
          ) : (
            <Btn
              variant="success"
              onClick={() => {
                flushPending();
                send({ type: "player_ready" });
              }}
            >
              Ya terminé
            </Btn>
          )}
        </StickyActionBar>
      )}
      {/* Timer mode already reports progress via readyCount right below "Ya
          terminé" — showing doneCount too said almost the same thing twice
          ("enviaron alguna respuesta" vs "ya terminaron"). Basta mode has no
          ready concept, so doneCount is its only progress indicator. */}
      {round.endMode === "timer" ? (
        <p className={clsx(T.muted, "mt-2 text-center")}>
          {readyCount} de {onlinePlayers.length} jugadores ya terminaron
        </p>
      ) : (
        <p className={clsx(T.muted, "mt-2 text-center")}>
          {round.doneCount} de {room.players.length} jugadores enviaron alguna respuesta
        </p>
      )}
    </div>
  );
}
