import clsx from "clsx";
import { T } from "../../../theme/styles/classes";

interface ReviewWordRowProps {
  word: string;
  /** Solo con config.showAuthor. */
  author: string | null;
  /** Veredicto del package de puntaje con los votos de ahora. */
  struckOut: boolean;
  votes: boolean[];
  myVote: boolean | undefined;
  locked: boolean;
  onVote: (valid: boolean) => void;
}

/** Una palabra en la revisión: la palabra (texto del jugador, siempre como texto), los votos y mis botones ✓ ✗. */
export function ReviewWordRow({ word, author, struckOut, votes, myVote, locked, onVote }: ReviewWordRowProps) {
  return (
    <div className="flex flex-wrap items-center gap-2.5 border-b border-jt-row-border py-2">
      {/* The word always takes the full row on its own — on a narrow phone, a
          long word plus a tally column plus two 36px buttons all fighting for
          one row left almost no breathing room, so the tally+buttons group
          wraps to its own line below instead. */}
      <div className="min-w-0 flex-[1_1_100%]">
        <p
          className={clsx(
            "m-0 break-words text-[15px] font-semibold [overflow-wrap:anywhere]",
            struckOut && "text-tf-bad-light line-through",
          )}
        >
          {word}
        </p>
        {author !== null && <p className="m-0 mt-0.5 text-xs text-jt-muted-text">{author}</p>}
      </div>
      <div className="flex flex-[1_1_auto] items-center justify-end gap-2.5">
        <div className="flex flex-wrap justify-end gap-0.5">
          {votes.map((valid, i) => (
            <span key={i} className={clsx("text-[11px]", valid ? "text-play-mint" : "text-tf-bad-light")}>
              {valid ? "✓" : "✗"}
            </span>
          ))}
        </div>
        <div className="flex shrink-0 gap-1.5">
          <button
            onClick={() => onVote(true)}
            disabled={locked}
            aria-pressed={myVote === true}
            aria-label={`Vale: ${word}`}
            className={clsx(T.btn(myVote === true ? "success" : "ghost", locked), "h-9 w-9 rounded-lg p-0 text-base")}
          >
            ✓
          </button>
          <button
            onClick={() => onVote(false)}
            disabled={locked}
            aria-pressed={myVote === false}
            aria-label={`No vale: ${word}`}
            className={clsx(T.btn(myVote === false ? "danger" : "ghost", locked), "h-9 w-9 rounded-lg p-0 text-base")}
          >
            ✗
          </button>
        </div>
      </div>
    </div>
  );
}
