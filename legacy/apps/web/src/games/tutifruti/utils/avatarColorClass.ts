import { avatarColor } from "../../../components/ui/Avatar";

// El color del avatar de cada jugador como clase estática (Tailwind no puede
// generar clases a partir de un valor en runtime): la paleta de Avatar tiene
// 8 colores, uno por clase. Un test verifica que ningún color quede sin clase.
const BG: Record<string, string> = {
  "#534AB7": "bg-[#534AB7]",
  "#0F6E56": "bg-[#0F6E56]",
  "#993C1D": "bg-[#993C1D]",
  "#185FA5": "bg-[#185FA5]",
  "#854F0B": "bg-[#854F0B]",
  "#993556": "bg-[#993556]",
  "#3B6D11": "bg-[#3B6D11]",
  "#A32D2D": "bg-[#A32D2D]",
};

/** Clase de fondo con el color del avatar de `name`. */
export function avatarBgClass(name: string): string {
  return BG[avatarColor(name)] ?? "bg-play-accent";
}
