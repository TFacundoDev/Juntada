import type { Ref } from "react";
import clsx from "clsx";
import type { ReviewRowModel } from "../../utils/review";
import { ReviewTags } from "./ReviewTags";
import { VoterDots } from "./VoterDots";
import { VerdictStamp } from "./VerdictStamp";

const VOTE_BUTTON =
  "size-[38px] flex-none cursor-pointer rounded-[11px] border border-play-card-border bg-jt-bg text-base font-extrabold disabled:cursor-default @max-tf-chico:size-[34px]";

/**
 * Una palabra en la revisión (.rv de la referencia): la palabra (texto del
 * jugador, siempre como texto), sus etiquetas, quién votó, el sello y mis
 * botones ✓ ✗. Una palabra que no vale se tacha con una raya roja.
 */
export function ReviewRow({
  row,
  letter,
  author,
  nameOf,
  locked,
  onScreen,
  reduced,
  rowRef,
  onVote,
}: {
  row: ReviewRowModel;
  letter: string;
  /** Solo con config.showAuthor. */
  author: string | null;
  nameOf: (id: string) => string;
  locked: boolean;
  /** La tarjeta está a la vista y se puede animar (no al reconectar). */
  onScreen: boolean;
  reduced: boolean;
  rowRef: Ref<HTMLDivElement>;
  onVote: (row: ReviewRowModel, tapped: boolean) => void;
}) {
  const out = row.stampVisible && !row.valid;
  return (
    <div
      ref={rowRef}
      className="relative flex items-center gap-1.5 overflow-hidden rounded-xl border border-play-card-border bg-play-card py-2 pr-2 pl-3"
    >
      <div className="min-w-0 flex-1 pr-[70px] @max-tf-chico:pr-[58px]">
        <span
          className={clsx(
            "relative inline-block text-[17px] font-bold break-words @max-tf-chico:text-[15px]",
            // La raya roja que tacha la palabra, de izquierda a derecha.
            "after:absolute after:top-[52%] after:-right-[3px] after:-left-[3px] after:h-[3px] after:origin-left after:rounded-[2px] after:bg-play-danger after:transition-[scale] after:duration-[350ms] after:ease-[cubic-bezier(.6,0,.3,1)] after:content-[''] motion-reduce:after:transition-none",
            out ? "text-play-muted after:scale-x-100" : "after:scale-x-0",
          )}
        >
          {row.word}
        </span>
        {author !== null && <span className="ml-1.5 text-xs text-play-muted">{author}</span>}
        <ReviewTags
          mine={row.mine}
          duplicate={row.duplicate}
          wrongLetter={row.wrongLetter}
          unique={row.unique}
          letter={letter}
          animate={onScreen && !reduced}
        />
        <VoterDots votes={row.votes} nameOf={nameOf} animate={onScreen && !reduced} />
      </div>
      <VerdictStamp valid={row.valid} visible={row.stampVisible} onScreen={onScreen} reduced={reduced} />
      <button
        type="button"
        disabled={locked}
        aria-pressed={row.myVote === true}
        aria-label={`Vale: ${row.word}`}
        onClick={() => onVote(row, true)}
        className={clsx(VOTE_BUTTON, row.myVote === true && "border-play-mint bg-play-mint text-tf-on-ok")}
      >
        ✓
      </button>
      <button
        type="button"
        disabled={locked}
        aria-pressed={row.myVote === false}
        aria-label={`No vale: ${row.word}`}
        onClick={() => onVote(row, false)}
        className={clsx(VOTE_BUTTON, row.myVote === false && "border-play-danger bg-play-danger text-white")}
      >
        ✗
      </button>
    </div>
  );
}
