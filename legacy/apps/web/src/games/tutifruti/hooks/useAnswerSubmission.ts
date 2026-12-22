import { useEffect, useRef, useState } from "react";
import type { RoundViewProps } from "../../gameTypes";

/**
 * Envío de las respuestas de la escritura: cada categoría se manda 400ms
 * después de dejar de tipear, y `flushPending` manda ya lo que falte (antes
 * de ¡Basta!, de "Ya terminé" y cuando termina la escritura). Movido tal
 * cual desde WritingPhase: el servidor acepta ese último envío dentro de su
 * margen de gracia (WRITING_GRACE_MS en engine.ts).
 */
export function useAnswerSubmission({
  letter,
  initial,
  writing,
  send,
}: {
  letter: string;
  initial: Record<string, string> | undefined;
  /** false en cuanto la fase deja de ser escritura (la pantalla sigue detrás del golpe). */
  writing: boolean;
  send: RoundViewProps["send"];
}) {
  const [values, setValues] = useState<Record<string, string>>(() => initial || {});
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
  const letterRef = useRef(letter);

  useEffect(() => {
    if (letterRef.current !== letter) {
      letterRef.current = letter;
      setValues(initial || {});
      // A new round means whatever was still pending from the previous
      // letter is moot — its categories don't even exist anymore.
      Object.values(debounceRefs.current).forEach(clearTimeout);
      debounceRefs.current = {};
      pendingRef.current = {};
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [letter]);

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

  // Al terminar la escritura (la pantalla queda montada detrás del golpe) y
  // al desmontar: lo último que se tipeó sale en ese mismo instante.
  useEffect(() => {
    if (!writing) flushPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [writing]);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => () => flushPending(), []);

  return { values, onChange, flushPending };
}
