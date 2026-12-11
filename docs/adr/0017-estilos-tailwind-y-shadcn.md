# 0017 — Estilos con Tailwind CSS y shadcn/ui

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Juntada va a tener muchos juegos con estética propia, pero tiene que sentirse
como una sola plataforma. Hace falta un sistema de estilos rápido de usar,
con tokens compartidos y componentes base accesibles.

## Decisión

- **Tailwind CSS** (versión estable vigente) para todos los estilos de `apps/web`, `packages/ui`, `packages/game-kit` y `packages/games`.
- **Tokens de diseño** (colores, tipografía, espaciado, radios, sombras, duraciones de animación) definidos una sola vez en `packages/ui` como variables de Tailwind.
- **shadcn/ui** para los componentes base (botón, modal, menú, input, toast): el código de cada componente se copia a `packages/ui` y se adapta a los tokens.
- Cada juego puede tener su tema, construido sobre los tokens.

## Alternativas consideradas

- **CSS Modules o CSS por archivo** — más control, pero sin sistema compartido; tiende a repetir valores.
- **Librerías de componentes instaladas** (MUI, Chakra) — rápidas, pero imponen su estética y cuesta personalizarlas.
- **CSS-in-JS** (styled-components) — costo en tiempo de ejecución y fricción con los componentes de servidor de Next.

## Consecuencias

- Positivas: coherencia visual, componentes accesibles (shadcn usa Radix por debajo), código propio y editable.
- Negativas: clases largas en el JSX; los componentes copiados de shadcn no se actualizan solos.
- Ningún color, tamaño o duración "suelto" en un juego: siempre desde tokens.
