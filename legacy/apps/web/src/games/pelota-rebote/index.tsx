import { ComingSoon } from "../../components/game-kit/ComingSoon";
import type { GameDef } from "../gameTypes";

// Estilo Pong: la pelota rebota en las paredes y cada jugador mueve su
// palito para devolverla. Menu entry only for now — see ComingSoon.
export const pelotaReboteGame: GameDef = {
  id: "pelota-rebote",
  label: "Pelota Rebote",
  icon: "🏓",
  description: "La pelota rebota por las paredes y cada jugador mueve su palito para devolverla. Si se te pasa, el punto es para el otro.",
  minPlayers: 2,
  category: "rapidos",
  comingSoon: true,
  rules: [
    "Cada jugador controla un palito en su lado de la cancha.",
    "La pelota rebota en las paredes y se acelera con cada golpe.",
    "Si la pelota pasa tu palito, el punto es para el rival.",
    "Gana quien llegue primero a los puntos acordados.",
  ],
  LocalGame: () => <ComingSoon label="Pelota Rebote" />,
  ConfigPanel: () => <ComingSoon label="Pelota Rebote" />,
  RoundView: () => <ComingSoon label="Pelota Rebote" />,
};
