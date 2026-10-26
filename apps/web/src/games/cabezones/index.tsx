import { ComingSoon } from "../../components/game-kit/ComingSoon";
import type { GameDef } from "../gameTypes";

// Fútbol de cabezones: un arco en cada punta, una pelota y ítems que caen
// del cielo. Menu entry only for now — see ComingSoon.
export const cabezonesGame: GameDef = {
  id: "cabezones",
  label: "Cabezones",
  icon: "⚽",
  description:
    "Un arco en cada punta y una pelota para patear. Meté más goles que tu rival y agarrá los ítems que caen del cielo para darte ventaja.",
  minPlayers: 2,
  category: "rapidos",
  comingSoon: true,
  rules: [
    "Cada jugador defiende su arco y ataca el del rival.",
    "Movete, saltá y pateá la pelota para meterla en el arco contrario.",
    "Del cielo caen ítems que te dan ventajas durante un rato.",
    "Gana quien meta más goles antes de que termine el tiempo.",
  ],
  LocalGame: () => <ComingSoon label="Cabezones" />,
  ConfigPanel: () => <ComingSoon label="Cabezones" />,
  RoundView: () => <ComingSoon label="Cabezones" />,
};
