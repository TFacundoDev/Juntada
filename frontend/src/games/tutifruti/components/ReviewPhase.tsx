import { useCallback, useLayoutEffect, useMemo, useRef } from "react";
import { shuffle } from "@juntada/core-utils";
import { usePrefersReducedMotion } from "../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useAnimationGate } from "../../../components/game-kit/hooks/useAnimationGate";
import type { RoundViewProps } from "../../gameTypes";
import type { TutifrutiRoundState } from "../types/roundView";
import { useTutifrutiSfxContext } from "../hooks/tutifrutiSfxContext";
import { useReviewPager } from "../hooks/useReviewPager";
import { useContainerWidth } from "../hooks/useContainerWidth";
import { buildReviewCategories, nextVote, unvotedCount, type ReviewRowModel } from "../utils/review";
import { CONTAINER_TABLET_PX } from "../utils/breakpoints";
import { RoundBadge } from "./RoundBadge";
import { ReviewHeader } from "./review/ReviewHeader";
import { ReviewCard } from "./review/ReviewCard";
import { ReviewRow } from "./review/ReviewRow";
import { ReviewBar } from "./review/ReviewBar";

// Entrada de las filas: giran en X desde -70°, 50ms entre una y otra (hasta la 14).
const ROW_IN: Keyframe[] = [
  { opacity: 0, transform: "rotateX(-70deg) translateY(-10px)" },
  { opacity: 1, transform: "none" },
];

// ── REVIEW: everyone marks everyone's answers valid/invalid, grouped by
// category — anonymous by default, or with each author's name when the host
// turns on config.showAuthor. Every online player confirms before the round
// is scored.
export function ReviewPhase({ room, me, send }: Pick<RoundViewProps, "room" | "me" | "send">) {
  const round = room.round as TutifrutiRoundState;
  const answers = round.answers!;
  const marks = round.marks!;
  const showAuthor = !!(room.config as { showAuthor?: boolean }).showAuthor;
  const sfx = useTutifrutiSfxContext();
  const reduced = usePrefersReducedMotion();
  const canAnimate = useAnimationGate();
  const iConfirmed = !!me && !!round.reviewConfirmed?.[me.playerId];

  const nameById = useMemo(() => new Map(room.players.map(p => [p.id, p.name])), [room.players]);
  const nameOf = useCallback((id: string) => nameById.get(id) ?? "?", [nameById]);

  // Always listing answers in room.players order would let anyone learn,
  // round after round, "position 2 is always Fulano" — recomputed only when
  // a new round actually starts, not on every incoming vote.
  const order = useMemo(() => shuffle(room.players.map(p => p.id)), [round.roundNumber]); // eslint-disable-line react-hooks/exhaustive-deps

  // Recomputed on every vote, with the same scoring package the server uses.
  const categories = useMemo(
    () => buildReviewCategories({ categories: round.categories, answers, marks, letter: round.letter, order, meId: me?.playerId }),
    [round.categories, answers, marks, round.letter, order, me?.playerId],
  );
  const unvoted = unvotedCount(categories);

  const rootRef = useRef<HTMLDivElement>(null);
  const paged = useContainerWidth(rootRef) < CONTAINER_TABLET_PX;
  const { page, go, cardRefs, swipeHandlers } = useReviewPager(categories.length, paged);

  const onVote = useCallback(
    (row: ReviewRowModel, tapped: boolean, categoryId: string) => {
      if (iConfirmed) return;
      sfx.play("pop");
      send({ type: "mark_word", targetPlayerId: row.playerId, categoryId, valid: nextVote(row.myVote, tapped) });
    },
    [iConfirmed, send, sfx],
  );

  const confirm = () => {
    sfx.play("stampOk");
    sfx.vibrate(15);
    send({ type: "confirm_review" });
  };

  // Las filas entran una vez, al mostrarse la revisión (no al reconectar).
  const rowEls = useRef<HTMLDivElement[]>([]);
  useLayoutEffect(() => {
    if (reduced || !canAnimate()) return;
    rowEls.current.forEach((el, i) =>
      el?.animate?.(ROW_IN, { duration: 420, delay: Math.min(i, 14) * 50, easing: "cubic-bezier(.2,.8,.3,1)", fill: "backwards" }),
    );
    // Solo al montar.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const online = room.players.filter(p => p.online);
  let rowIndex = 0;

  return (
    <div ref={rootRef} className="flex min-h-[calc(100dvh-140px)] flex-col">
      <RoundBadge round={round} />
      <ReviewHeader reviewEnd={round.reviewEnd ?? null} showAuthor={showAuthor} />
      <div
        className="grid grid-cols-1 gap-3 pb-3 [perspective:800px] @min-tf-tablet:grid-cols-2 @min-tf-compu:grid-cols-3 @min-tf-compu:gap-3.5"
        {...swipeHandlers}
      >
        {categories.map(({ category, rows }, i) => {
          const active = !paged || i === page;
          const onScreen = active && canAnimate();
          return (
            <ReviewCard
              key={category.id}
              category={category}
              index={i}
              count={categories.length}
              active={active}
              cardRef={el => {
                cardRefs.current[i] = el;
              }}
              onPrev={() => go(-1)}
              onNext={() => go(1)}
            >
              {rows.map(row => {
                const at = rowIndex++;
                return (
                  <ReviewRow
                    key={row.playerId}
                    row={row}
                    letter={round.letter}
                    author={showAuthor ? nameOf(row.playerId) : null}
                    nameOf={nameOf}
                    locked={iConfirmed}
                    onScreen={onScreen}
                    reduced={reduced}
                    rowRef={el => {
                      if (el) rowEls.current[at] = el;
                    }}
                    onVote={(r, tapped) => onVote(r, tapped, category.id)}
                  />
                );
              })}
            </ReviewCard>
          );
        })}
      </div>
      <ReviewBar
        unvoted={unvoted}
        players={online.map(p => ({ id: p.id, name: p.name, confirmed: !!round.reviewConfirmed?.[p.id] }))}
        iConfirmed={iConfirmed}
        animate={canAnimate() && !reduced}
        onConfirm={confirm}
      />
    </div>
  );
}
