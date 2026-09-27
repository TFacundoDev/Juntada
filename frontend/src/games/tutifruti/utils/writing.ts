// Reglas y textos de la pantalla de escritura, sin React: qué cuenta como
// completo, el chequeo de letra, cuándo un rival está listo y qué dice el
// golpe de fin de escritura. Textos tal cual la referencia v2.
import { startsWithLetter } from "@juntada/tutifruti-words";

export type LetterVerdict = "ok" | "bad" | null;

/** Cuántas categorías tienen texto (los espacios solos no cuentan, igual que el servidor). */
export function filledCount(values: Record<string, string | undefined>, categoryIds: readonly string[]): number {
  return categoryIds.filter(id => (values[id] || "").trim()).length;
}

/** ✓ si empieza con la letra, ✗ si no, nada si está vacío. */
export function letterVerdict(value: string, letter: string): LetterVerdict {
  if (!value.trim()) return null;
  return startsWithLetter(value, letter) ? "ok" : "bad";
}

/** Un rival está listo si completó todo, o si marcó "Ya terminé" en modo tiempo. */
export function isRivalDone(progress: number, total: number, ready: boolean, endMode: "timer" | "basta"): boolean {
  return progress >= total || (endMode === "timer" && ready);
}

/** Lo que se lee al lado del rival en compu: "k/N" o "listo ✓". */
export function rivalStatus(progress: number, total: number, done: boolean): string {
  return done ? "listo ✓" : `${Math.min(progress, total)}/${total}`;
}

/** "las N" o, con una sola categoría, "la categoría" (singular correcto). */
export function allCategoriesText(total: number): string {
  return total === 1 ? "la categoría" : `las ${total}`;
}

export function bastaButtonLabel(filled: number, total: number): string {
  return filled >= total ? "¡BASTA!" : `Completá ${allCategoriesText(total)} para cantar ¡Basta!`;
}

export interface SlamText {
  big: string;
  sub: string;
}

/**
 * Texto del golpe según cómo terminó la escritura: alguien cantó ¡Basta!, se
 * terminó el reloj, o en modo tiempo todos marcaron "Ya terminé".
 */
export function slamText({
  bastaBy,
  meId,
  bastaName,
  allReady,
}: {
  bastaBy: string | null | undefined;
  meId: string | undefined;
  bastaName: string | undefined;
  allReady: boolean;
}): SlamText {
  if (bastaBy) return { big: "¡BASTA!", sub: bastaBy === meId ? "Lo cantaste vos" : `Lo cantó ${bastaName ?? "alguien"}` };
  if (allReady) return { big: "¡LISTOS!", sub: "Terminaron todos" };
  return { big: "¡TIEMPO!", sub: "Se terminó el reloj" };
}
