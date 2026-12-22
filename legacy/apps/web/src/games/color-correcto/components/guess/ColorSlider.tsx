import type { CSSProperties } from "react";
import clsx from "clsx";

// Pista de 36 px con el degradé real y la bolita del color actual con borde
// blanco, que crece al arrastrar. Los pseudo-elementos de cada motor van por
// variantes arbitrarias: sin <style> ni .css propio.
const INPUT = clsx(
  "m-0 block h-9 w-full cursor-pointer appearance-none rounded-[18px] bg-(image:--track) shadow-[inset_0_0_0_1px_rgba(255,255,255,.18)] disabled:cursor-default",
  "[&::-webkit-slider-runnable-track]:h-9 [&::-webkit-slider-runnable-track]:bg-transparent",
  "[&::-webkit-slider-thumb]:size-9 [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:border-4 [&::-webkit-slider-thumb]:border-solid [&::-webkit-slider-thumb]:border-white [&::-webkit-slider-thumb]:bg-(--thumb) [&::-webkit-slider-thumb]:shadow-[0_4px_12px_rgba(0,0,0,.4)] [&::-webkit-slider-thumb]:transition-transform [&::-webkit-slider-thumb]:duration-150 active:[&::-webkit-slider-thumb]:scale-[1.18]",
  "[&::-moz-range-track]:h-9 [&::-moz-range-track]:bg-transparent [&::-moz-range-progress]:bg-transparent",
  "[&::-moz-range-thumb]:size-7 [&::-moz-range-thumb]:rounded-full [&::-moz-range-thumb]:border-4 [&::-moz-range-thumb]:border-solid [&::-moz-range-thumb]:border-white [&::-moz-range-thumb]:bg-(--thumb) [&::-moz-range-thumb]:shadow-[0_4px_12px_rgba(0,0,0,.4)]",
);

interface ColorSliderProps {
  id: string;
  label: string;
  value: number;
  max: number;
  unit: string;
  /** Degradé de la pista y color de la bolita (cambian en vivo). */
  track: string;
  thumb: string;
  /** Lo que lee un lector de pantalla: el valor y el nombre del color. */
  valueText: string;
  disabled: boolean;
  onChange: (value: number) => void;
  onDragStart: () => void;
  onDragEnd: () => void;
}

export function ColorSlider({
  id,
  label,
  value,
  max,
  unit,
  track,
  thumb,
  valueText,
  disabled,
  onChange,
  onDragStart,
  onDragEnd,
}: ColorSliderProps) {
  return (
    <div className="mb-4 landscape-short:mb-2">
      <label htmlFor={id} className="mb-[7px] flex justify-between landscape-short:mb-1 text-xs font-bold text-white/72">
        {label}
        <span className="tabular-nums">
          {value}
          {unit}
        </span>
      </label>
      <input
        id={id}
        type="range"
        min={0}
        max={max}
        value={value}
        disabled={disabled}
        aria-valuetext={valueText}
        style={{ "--track": track, "--thumb": thumb } as CSSProperties}
        className={INPUT}
        onChange={e => onChange(Number(e.target.value))}
        onPointerDown={onDragStart}
        onPointerUp={onDragEnd}
        onPointerCancel={onDragEnd}
      />
    </div>
  );
}
