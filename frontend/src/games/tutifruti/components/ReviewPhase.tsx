import { useMemo } from "react";
import clsx from "clsx";
import { T } from "../../../theme/styles/classes";
import { Btn } from "../../../components/ui/Btn";
import { StickyActionBar } from "../../../components/setup/StickyActionBar";
import { useCountdownSeconds } from "../../../components/game-kit/hooks/useCountdownSeconds";
import { shuffle } from "@juntada/core-utils";
import { scoreCategory } from "@juntada/tutifruti-scoring";
import type { RoundViewProps } from "../../gameTypes";
import type { TutifrutiRoundState } from "../types/roundView";
import { RoundBadge } from "./RoundBadge";
import { LetterReveal } from "./LetterReveal";
import { TimerBadge } from "./TimerBadge";
import { ReviewWordRow } from "./ReviewWordRow";
import { staggerClass } from "../utils/staggerClass";
import { STICKY_BAR_CLEARANCE_CLASS } from "../utils/stickyBarClearance";

// ── REVIEW: mark everyone's answers valid/invalid, grouped by category —
// anonymous by default (just the word and the votes on it), or with the
// author's name shown next to each word when the host turns on
// config.showAuthor (see ConfigPanel's "Autor de cada palabra" toggle).
// Everyone (including the word's own author) can vote on any word, and every
// player has to confirm before the round's scores get tallied.
export function ReviewPhase({ room, me, send }: Pick<RoundViewProps, "room" | "me" | "send">) {
  const round = room.round as TutifrutiRoundState;
  const answers = round.answers!;
  const marks = round.marks!;
  const showAuthor = !!(room.config as { showAuthor?: boolean }).showAuthor;
  const nameById = new Map(room.players.map(p => [p.id, p.name]));
  const online = room.players.filter(p => p.online);
  const confirmedCount = online.filter(p => round.reviewConfirmed?.[p.id]).length;
  const iConfirmed = !!me && !!round.reviewConfirmed?.[me.playerId];
  const reviewEnd = round.reviewEnd ?? null;
  const { secs } = useCountdownSeconds(reviewEnd);
  const timeLeft = reviewEnd ? secs : null;

  // Always listing answers in room.players order would let anyone learn,
  // round after round, "position 2 is always Fulano" — recomputed only when
  // a new round actually starts (roundNumber changes), not on every
  // re-render from an incoming vote, so it stays stable for the whole review.
  const shuffledPlayerIds = useMemo(() => shuffle(room.players.map(p => p.id)), [round.roundNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  // Recomputed on every vote: each category's rows with the verdict the
  // backend will apply (the same scoring package), plus how many words
  // nobody has voted on yet.
  const { categories, unvotedCount } = useMemo(() => {
    let unvoted = 0;
    const cats = round.categories
      .map(cat => {
        const words: Record<string, string | undefined> = {};
        const catMarks: Record<string, Record<string, boolean> | undefined> = {};
        Object.keys(answers).forEach(pid => {
          words[pid] = answers[pid]?.[cat.id];
          catMarks[pid] = marks[pid]?.[cat.id];
        });
        const verdicts = scoreCategory({ participantIds: Object.keys(answers), words, marks: catMarks, letter: round.letter });
        // A whitespace-only "answer" scores as blank, so it isn't a row to vote on.
        const rows = shuffledPlayerIds
          .filter(pid => verdicts[pid]?.word)
          .map(pid => {
            const votes = catMarks[pid] || {};
            if (Object.keys(votes).length === 0) unvoted++;
            return { playerId: pid, word: verdicts[pid].word, struckOut: !verdicts[pid].valid, votes };
          });
        return { cat, rows };
      })
      .filter(c => c.rows.length > 0);
    return { categories: cats, unvotedCount: unvoted };
  }, [round.categories, round.letter, answers, marks, shuffledPlayerIds]);

  return (
    <div className={STICKY_BAR_CLEARANCE_CLASS}>
      <RoundBadge round={round} />
      <LetterReveal letter={round.letter} label="Letra" size="sm" />
      {timeLeft != null && <TimerBadge label="Tiempo para revisar" timeLeft={timeLeft} />}
      <div className="grid grid-cols-1 gap-3.5 min-[900px]:grid-cols-2">
        {categories.map(({ cat, rows }, i) => (
          <div key={cat.id} className={clsx(T.card, staggerClass(i))}>
            <span className={T.label}>
              {cat.icon ? `${cat.icon} ` : ""}
              {cat.label}
            </span>
            {rows.map(({ playerId, word, struckOut, votes }) => (
              <ReviewWordRow
                key={playerId}
                word={word}
                author={showAuthor ? (nameById.get(playerId) ?? "?") : null}
                struckOut={struckOut}
                votes={Object.values(votes)}
                myVote={me ? votes[me.playerId] : undefined}
                locked={iConfirmed}
                onVote={valid => send({ type: "mark_word", targetPlayerId: playerId, categoryId: cat.id, valid })}
              />
            ))}
          </div>
        ))}
      </div>
      {!iConfirmed && unvotedCount > 0 && (
        <p className="mb-2 text-center text-xs text-jt-warn-text">
          {unvotedCount} respuesta{unvotedCount === 1 ? "" : "s"} sin ningún voto todavía — sin votos cuentan como válidas.
        </p>
      )}
      <StickyActionBar>
        {iConfirmed ? (
          <div className={clsx(T.card, "text-center")}>
            <p className="m-0 text-play-mint">
              Confirmaste los puntajes — esperando a los demás ({confirmedCount}/{online.length})
            </p>
          </div>
        ) : (
          <Btn variant="success" onClick={() => send({ type: "confirm_review" })}>
            Confirmar puntajes ({confirmedCount}/{online.length})
          </Btn>
        )}
      </StickyActionBar>
    </div>
  );
}
