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

// Sala suelta (sin grupo): "Volver" en plena partida (leave_round) no saca al
// jugador del juego. Un invitado espera en la sala mientras el resto sigue;
// el anfitrión, sin quien la lleve la partida no sigue, así que la corta y
// vuelven todos al lobby.
export const RETURN_TO_ROOM_CONFIRM = {
  title: "¿Salir de la partida?",
  message: "Esperás en la sala mientras el resto sigue jugando, y volvés a entrar cuando termine la partida.",
  confirmLabel: "Sí, salir",
};

export const RETURN_TO_ROOM_HOST_CONFIRM = {
  title: "¿Volver a la sala?",
  message: "Sos el anfitrión: la partida se corta para todos y vuelven al lobby de la sala. El puntaje de esta partida se pierde.",
  confirmLabel: "Sí, volver",
};
