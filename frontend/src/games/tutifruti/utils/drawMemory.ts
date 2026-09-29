// Recuerda en este navegador qué rondas ya mostraron el giro de la ruleta:
// al recargar o reconectar en plena fase de sorteo se muestra la insignia
// directo en vez de volver a girar. sessionStorage puede no existir o fallar
// (modo privado): sin él, la ruleta gira igual y nada se rompe.

const key = (roomCode: string, roundNumber: number) => `tutifruti:drawn:${roomCode}:${roundNumber}`;

export function wasDrawn(roomCode: string, roundNumber: number): boolean {
  try {
    return sessionStorage.getItem(key(roomCode, roundNumber)) === "1";
  } catch {
    return false;
  }
}

export function markDrawn(roomCode: string, roundNumber: number): void {
  try {
    sessionStorage.setItem(key(roomCode, roundNumber), "1");
  } catch {
    /* storage unavailable — the spin just replays next time */
  }
}
