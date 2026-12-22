import type { Hsl } from "@juntada/color-correcto-scoring";

export interface SliderTracks {
  hue: string;
  saturation: string;
  lightness: string;
}

const HUE_STOPS = [0, 60, 120, 180, 240, 300, 360];

/**
 * Degradé real de cada deslizador para el color actual (setGuessUI de la
 * referencia): cada pista muestra qué pasa si movés solo ese valor. El tono
 * se pinta con saturación y brillo acotados para que la pista no quede gris
 * ni negra cuando el color actual lo es.
 */
export function sliderTracks({ h, s, l }: Hsl): SliderTracks {
  const hueS = Math.max(s, 35);
  const hueL = Math.min(Math.max(l, 35), 65);
  return {
    hue: `linear-gradient(90deg,${HUE_STOPS.map(stop => `hsl(${stop},${hueS}%,${hueL}%)`).join(",")})`,
    saturation: `linear-gradient(90deg,hsl(${h},0%,${l}%),hsl(${h},100%,${l}%))`,
    lightness: `linear-gradient(90deg,hsl(${h},${s}%,0%),hsl(${h},${s}%,50%),hsl(${h},${s}%,100%))`,
  };
}
