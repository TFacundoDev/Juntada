import clsx from "clsx";
import { T } from "../../../../theme/styles/classes";

/** Dos opciones excluyentes lado a lado (la elegida resaltada), con su explicación abajo. */
export function SegmentedPair({
  label,
  options,
  value,
  onChange,
  hint,
}: {
  label: string;
  options: [{ value: boolean | string; label: string }, { value: boolean | string; label: string }];
  value: boolean | string;
  onChange: (value: boolean | string) => void;
  hint: string;
}) {
  return (
    <>
      <span className={T.label}>{label}</span>
      <div className="mt-1 flex gap-2">
        {options.map(o => (
          <button
            key={String(o.value)}
            type="button"
            aria-pressed={o.value === value}
            onClick={() => onChange(o.value)}
            className={clsx(T.btn(o.value === value ? "primary" : "ghost"), T.segmentedBtnOverride)}
          >
            {o.label}
          </button>
        ))}
      </div>
      <p className={clsx(T.muted, "mt-2.5 leading-[1.4]")}>{hint}</p>
    </>
  );
}
