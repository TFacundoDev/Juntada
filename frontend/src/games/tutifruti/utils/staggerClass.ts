// Entrada escalonada de listas (categorías al escribir, cards de revisión):
// cada ítem entra 40 ms después del anterior, con tope en el sexto. Las
// clases van escritas enteras para que Tailwind las detecte al compilar.
const DELAYS = [
  "[animation-delay:0ms]",
  "[animation-delay:40ms]",
  "[animation-delay:80ms]",
  "[animation-delay:120ms]",
  "[animation-delay:160ms]",
  "[animation-delay:200ms]",
] as const;

export function staggerClass(index: number): string {
  return `animate-tf-stagger-in motion-reduce:animate-none ${DELAYS[Math.min(index, DELAYS.length - 1)]}`;
}
