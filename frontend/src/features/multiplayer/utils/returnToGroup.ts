// "Volver al grupo" ya no es un control propio en pantalla — es lo que hace
// la flecha "Volver" del navbar (AppHeader) cuando el jugador está dentro de
// una instancia de un grupo (ver goBack en hooks/useAppNavigation.ts). Este
// archivo solo junta la pregunta y el texto de confirmación que esa acción
// comparte entre el hook de navegación (decide si confirmar) y el diálogo
// (AppConfirmDialogs) que efectivamente la muestra.

/**
 * El único lugar donde se decide, para una sala, si "hay algo que perder en
 * este momento" — cualquier fase que no sea "lobby" significa que una ronda
 * (o su pantalla de resultado) está en curso.
 */
export function roomHasProgress(roomPhase: string | null | undefined): boolean {
  return roomPhase != null && roomPhase !== "lobby";
}

/** Adónde lleva "Volver" en plena partida online: al grupo o a la sala. */
export type ReturnTarget = "group" | "room";

export const RETURN_TO_GROUP_CONFIRM = {
  title: "¿Volver al grupo?",
  message: "Vas a salir de esta partida en curso y perder tu progreso. El resto puede seguir jugando sin vos.",
  confirmLabel: "Sí, volver",
};

// Sala suelta (sin grupo): "Volver" en plena partida la corta para todos y
// los lleva de nuevo al lobby (back_to_lobby), en vez de sacar al jugador del
// juego — lo mismo que ya hace el grupo al volver a su pantalla.
export const RETURN_TO_ROOM_CONFIRM = {
  title: "¿Volver a la sala?",
  message: "La partida se corta para todos y vuelven al lobby de la sala. El puntaje de esta partida se pierde.",
  confirmLabel: "Sí, volver",
};
