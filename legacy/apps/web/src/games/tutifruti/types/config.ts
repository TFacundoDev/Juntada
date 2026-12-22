import type { TutifrutiCategory } from "./roundView";

// Lo que el panel de configuración del lobby lee de room.config (lo arma el
// engine en createConfig; todo opcional por si llega un config viejo).
export interface TutifrutiConfigView {
  customCategories?: TutifrutiCategory[];
  activeCategories?: Record<string, boolean>;
  enabledLetters?: Record<string, boolean>;
  randomCategoryMode?: boolean;
  randomCategoryCount?: number;
  rounds: number;
  endMode: "timer" | "basta";
  roundTime: number;
  showAuthor?: boolean;
}

export type UpdateConfig = (patch: Record<string, unknown>) => void;
