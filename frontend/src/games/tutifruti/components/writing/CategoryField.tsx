import { useEffect, useId, useRef, useState, type KeyboardEvent, type Ref } from "react";
import clsx from "clsx";
import { usePrefersReducedMotion } from "../../../../components/game-kit/hooks/usePrefersReducedMotion";
import { useTutifrutiSfxContext } from "../../hooks/tutifrutiSfxContext";
import { letterVerdict, type LetterVerdict } from "../../utils/writing";
import type { TutifrutiCategory } from "../../types/roundView";
import { TUTIFRUTI_MAX_ANSWER_LENGTH } from "@juntada/shared-types";

// El chequeo de letra espera a que se deje de tipear (checkInput de la referencia).
const CHECK_DELAY_MS = 450;

const SHAKE: Keyframe[] = [
  { transform: "translateX(0)" },
  { transform: "translateX(-7px)" },
  { transform: "translateX(6px)" },
  { transform: "translateX(-3px)" },
  { transform: "none" },
];

/**
 * Tarjeta de una categoría (.cat de la referencia): ícono, nombre chico y el
 * campo grande. 450ms después de dejar de tipear, y al salir del campo, dice
 * si empieza con la letra: ✓ que aparece girando, o ✗ con sacudida.
 */
export function CategoryField({
  category,
  letter,
  value,
  locked,
  inputRef,
  onChange,
  onEnter,
  onType,
  onFocus,
}: {
  category: TutifrutiCategory;
  letter: string;
  value: string;
  locked: boolean;
  inputRef: Ref<HTMLInputElement>;
  onChange: (value: string) => void;
  /** Enter sin Ctrl/Cmd: pasar a la categoría siguiente. */
  onEnter: () => void;
  onType: () => void;
  onFocus: (card: HTMLElement) => void;
}) {
  const sfx = useTutifrutiSfxContext();
  const reduced = usePrefersReducedMotion();
  const cardRef = useRef<HTMLLabelElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);
  const [verdict, setVerdict] = useState<LetterVerdict>(() => letterVerdict(value, letter));
  const verdictRef = useRef(verdict);
  const debounce = useRef<ReturnType<typeof setTimeout>>();
  // El nombre accesible es solo el de la categoría (sin el ícono de la tarjeta).
  const nameId = useId();
  useEffect(() => () => clearTimeout(debounce.current), []);

  const check = (next: string) => {
    const now = letterVerdict(next, letter);
    if (now === verdictRef.current) return;
    verdictRef.current = now;
    setVerdict(now);
    if (now === "ok") {
      sfx.play("good");
      if (!reduced)
        markRef.current?.animate?.([{ transform: "scale(0) rotate(-90deg)" }, { transform: "scale(1.3)" }, { transform: "scale(1)" }], {
          duration: 350,
          easing: "ease-out",
        });
    } else if (now === "bad") {
      sfx.play("bad");
      sfx.vibrate(20);
      if (!reduced) cardRef.current?.animate?.(SHAKE, { duration: 320 });
    }
  };

  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && !e.ctrlKey && !e.metaKey) {
      e.preventDefault();
      onEnter();
    }
  };

  return (
    <label
      ref={cardRef}
      className={clsx(
        "relative flex items-center gap-2.5 rounded-[14px] border py-1.5 pr-2.5 pl-3 transition-[border-color,background-color] duration-[250ms] @min-tf-compu:px-3.5 @min-tf-compu:py-2.5",
        verdict === "ok"
          ? "border-[rgba(93,202,165,0.55)] bg-[rgba(93,202,165,0.06)]"
          : verdict === "bad"
            ? "border-[rgba(226,75,74,0.6)] bg-[rgba(226,75,74,0.07)]"
            : "border-play-card-border bg-play-card focus-within:border-play-accent-strong focus-within:bg-[rgba(127,119,221,0.08)]",
        locked && "opacity-75",
      )}
    >
      <span aria-hidden="true" className="w-[26px] text-center text-xl">
        {category.icon}
      </span>
      <span className="flex min-w-0 flex-1 flex-col">
        <small id={nameId} className="text-[11px] font-semibold text-play-muted">
          {category.label}
        </small>
        <input
          ref={inputRef}
          value={value}
          disabled={locked}
          aria-labelledby={nameId}
          aria-invalid={verdict === "bad"}
          maxLength={TUTIFRUTI_MAX_ANSWER_LENGTH}
          autoComplete="off"
          autoCapitalize="words"
          spellCheck={false}
          enterKeyHint="next"
          placeholder={`Con ${letter}…`}
          onChange={e => {
            onChange(e.target.value);
            onType();
            clearTimeout(debounce.current);
            const next = e.target.value;
            debounce.current = setTimeout(() => check(next), CHECK_DELAY_MS);
          }}
          onBlur={e => {
            clearTimeout(debounce.current);
            check(e.target.value);
          }}
          onFocus={() => cardRef.current && onFocus(cardRef.current)}
          onKeyDown={onKeyDown}
          className="w-full border-0 bg-transparent pt-0.5 pb-1 font-figtree text-[17px] font-semibold text-play-ink outline-none placeholder:font-normal placeholder:text-[rgba(107,100,144,0.7)] disabled:pointer-events-none @min-tf-compu:text-[19px]"
        />
      </span>
      <span
        ref={markRef}
        aria-hidden="true"
        className={clsx(
          "grid size-[26px] flex-none place-items-center rounded-full text-sm font-bold",
          verdict === "ok" && "bg-play-mint text-tf-on-ok",
          verdict === "bad" && "bg-play-danger text-white",
          !verdict && "opacity-0",
        )}
      >
        {verdict === "ok" ? "✓" : verdict === "bad" ? "✗" : ""}
      </span>
    </label>
  );
}
