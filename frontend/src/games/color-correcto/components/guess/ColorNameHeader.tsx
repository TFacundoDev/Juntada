import { colorName, type Hsl } from "@juntada/color-correcto-scoring";
import { hexFromHsl } from "../ColorPicker";

/**
 * El nombre del color que vas armando, en grande, con su hex. `hex` pisa al
 * calculado cuando el intento ya se envió (el HSL que se reconstruye del hex
 * puede correrse un paso por canal).
 */
export function ColorNameHeader({ value, hex }: { value: Hsl; hex?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center text-center landscape-short:col-start-1">
      <div className="min-h-12 font-instrument text-[44px] leading-[1.05]">{colorName(value)}</div>
      <div className="mt-1.5 text-[13px] font-bold tracking-[.08em] text-cc-fg-soft tabular-nums">
        {(hex ?? hexFromHsl(value)).toUpperCase()}
      </div>
    </div>
  );
}
