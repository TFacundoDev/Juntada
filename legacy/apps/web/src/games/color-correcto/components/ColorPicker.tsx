import { useId, useMemo, useRef } from "react";
import { colorName, hslToHex, type Hsl } from "@juntada/color-correcto-scoring";
import { useColorCorrectoSfxContext } from "../hooks/colorCorrectoSfxContext";
import { sliderTracks } from "../utils/sliderTracks";
import { crossedStep, SLIDER_TICK_MS } from "../utils/sliderFeedback";
import { ColorSlider } from "./guess/ColorSlider";

export type { Hsl };

// Tanto local como online arrancan cada intento en el mismo gris neutro.
export const NEUTRAL_HSL: Hsl = { h: 0, s: 0, l: 50 };

export function hexFromHsl(value: Hsl): string {
  return hslToHex(value.h, value.s, value.l);
}

const SLIDERS: { key: keyof Hsl; label: string; max: number; unit: string }[] = [
  { key: "h", label: "Tono", max: 360, unit: "°" },
  { key: "s", label: "Saturación", max: 100, unit: "%" },
  { key: "l", label: "Brillo", max: 100, unit: "%" },
];

/**
 * Tono, saturación y brillo (estilo dialed.gg). Mientras arrastrás suena un
 * zumbido que sigue al color y vibra un toque cada tanto recorrido.
 */
export function ColorPicker({ value, onChange, disabled = false }: { value: Hsl; onChange: (next: Hsl) => void; disabled?: boolean }) {
  const sfx = useColorCorrectoSfxContext();
  const baseId = useId();
  const lastBuzz = useRef<Hsl>(value);
  const tracks = useMemo(() => sliderTracks(value), [value]);
  const hex = hexFromHsl(value);
  const name = colorName(value);
  const trackOf: Record<keyof Hsl, string> = { h: tracks.hue, s: tracks.saturation, l: tracks.lightness };

  const change = (key: keyof Hsl, v: number) => {
    const next = { ...value, [key]: v };
    onChange(next);
    sfx.droneUpdate(next);
    if (crossedStep(key, v, lastBuzz.current[key])) {
      lastBuzz.current = { ...lastBuzz.current, [key]: v };
      sfx.vibrate(SLIDER_TICK_MS);
    }
  };

  return (
    <div>
      {SLIDERS.map(({ key, label, max, unit }) => (
        <ColorSlider
          key={key}
          id={`${baseId}-${key}`}
          label={label}
          value={value[key]}
          max={max}
          unit={unit}
          track={trackOf[key]}
          thumb={hex}
          valueText={`${value[key]}${unit}, ${name}`}
          disabled={disabled}
          onChange={v => change(key, v)}
          onDragStart={() => sfx.droneStart(value)}
          onDragEnd={sfx.droneStop}
        />
      ))}
    </div>
  );
}
