import type { Hsl } from "./color";

// Upper hue bound (exclusive) of each named band, in order — the table from
// docs/referencias/color-correcto-referencia-v2.html.
const HUE_NAMES: [number, string][] = [
  [12, "rojo"],
  [35, "naranja"],
  [52, "amarillo oscuro"],
  [64, "amarillo"],
  [85, "lima"],
  [150, "verde"],
  [172, "verde agua"],
  [195, "turquesa"],
  [215, "celeste"],
  [250, "azul"],
  [280, "violeta"],
  [318, "magenta"],
  [345, "rosa"],
  [360, "rojo"],
];

function grayName(l: number): string {
  if (l < 25) return "casi negro";
  if (l > 78) return "casi blanco";
  if (l < 45) return "gris oscuro";
  if (l > 60) return "gris claro";
  return "gris";
}

/** Spanish name of a color ("celeste", "rojo oscuro", "gris claro", "mostaza"...). */
export function colorName({ h, s, l }: Hsl): string {
  if (s < 12) return grayName(l);
  const hue = ((h % 360) + 360) % 360;
  let name = (HUE_NAMES.find(([max]) => hue < max) ?? HUE_NAMES[HUE_NAMES.length - 1])[1];
  if (name === "amarillo oscuro" && l > 55) name = "mostaza";
  const modifier = l < 28 ? " oscuro" : l > 72 ? " claro" : s < 38 ? " apagado" : "";
  return name + modifier;
}
