// Alto de cada pantalla del juego: todo el viewport menos el navbar de la
// app (--jt-content-pad-top), la fila de "Ronda N" y el padding inferior del
// contenedor, para que mostrar y adivinar usen el alto entero sin scroll.
export const SCREEN_HEIGHT = "min-h-[calc(100dvh-var(--jt-content-pad-top)-104px)]";

// Desde compu, mostrar y adivinar quedan centradas a 520 px (referencia v2).
export const CENTERED_COLUMN = "@min-cc-compu:mx-auto @min-cc-compu:w-full @min-cc-compu:max-w-[520px]";
