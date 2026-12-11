# 0025 — Cuándo usar CSS además de Tailwind

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

El ADR 0017 adopta Tailwind para todo. Hay cosas que Tailwind no expresa bien
(animaciones con keyframes, selectores complejos, estilos de librerías de
terceros, valores que cambian en tiempo real) y sin una regla cada juego
resolvería eso a su manera.

## Decisión

Tailwind es la opción por defecto. Fuera de Tailwind, solo estas salidas, en este orden:

| Necesidad | Solución |
| --- | --- |
| Tokens (colores, fuentes, radios, duraciones) | Variables en el `@theme` de `packages/ui` (configuración de Tailwind en CSS) |
| Variantes de un componente | `cva` + `cn()` (`tailwind-merge`), como hace shadcn |
| Valor que cambia en tiempo real (posición, progreso, color de un jugador) | Variable CSS en `style={{ "--progreso": x }}` y clase que la usa (`w-(--progreso)`) |
| Utilidad que se repite y no existe | `@utility` en el CSS de `packages/ui` |
| Keyframes, selectores complejos, `@supports`, estilos de una librería externa | **CSS Module** (`Componente.module.css`) junto al componente, usando las variables de los tokens |
| Canvas, WebGL, PixiJS, three.js | No es CSS: se estiliza dentro del motor gráfico, leyendo los tokens |

No se usa:

- `@apply` para recrear clases tipo BEM (vuelve a CSS clásico con pasos extra); solo en casos puntuales como estilos de contenido de terceros.
- Colores o tamaños sueltos, ni en Tailwind (`bg-[#f00]`) ni en CSS: siempre tokens.
- `style` en línea con valores fijos.
- CSS global fuera de `packages/ui`.

## Alternativas consideradas

- **Tailwind sin excepciones** — obliga a clases arbitrarias ilegibles para animaciones y selectores complejos.
- **CSS libre donde haga falta** — cada juego termina con su propio sistema.

## Consecuencias

- Positivas: el CSS que existe es poco, está junto a su componente y usa los mismos tokens.
- Negativas: hay que revisar en los PRs que los CSS Modules no crezcan para cosas que Tailwind sí cubre.
