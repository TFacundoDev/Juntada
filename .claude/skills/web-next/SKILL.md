---
name: web-next
description: Cómo construir apps/web y packages/games con Next.js App Router — route groups (landing) y (juego), frontera servidor/cliente, carga diferida por juego, contrato GameModule, conexión a Colyseus, motores 2D/3D y tokens de diseño. Usar SIEMPRE que se toque apps/web, packages/games, packages/game-kit o packages/ui.
---

# Web con Next.js

Para reglas generales de rendimiento de React/Next, usar también la skill
`vercel-react-best-practices` si está instalada.

## Rutas

```
apps/web/app/
├── (landing)/   páginas públicas: componentes de servidor, metadata y SEO
└── (juego)/     app de juegos: layout con la conexión, pantallas de cliente
```

- Por defecto todo es componente de servidor. `"use client"` solo en el
  componente más chico que necesite estado, eventos o APIs del navegador.
- La landing no importa nada de `packages/games`.

## Juegos

Cada juego en `packages/games/<juego>` exporta un `GameModule`:

```ts
export interface GameModule {
  id: string;
  meta: { nombre: string; jugadores: [min: number, max: number]; tipo: "simple" | "2d" | "3d" };
  Juego: React.ComponentType<{ sesion: GameSession }>;
  crearSesionLocal?: () => GameSession;     // si soporta modo local
  tema?: TemaJuego;
}
```

- El registro de juegos en web usa `next/dynamic(() => import("@juntada/game-x"), { ssr: false })`.
  Nunca importar un juego de forma estática.
- El componente del juego recibe una `GameSession` (ADR 0018) con `vista` y `enviar(accion)`;
  nunca sabe si la partida es online o local, y no abre conexiones propias.
  El adaptador online (Colyseus) vive en `apps/web`; la sesión local, en `game-kit`.
- Si el juego soporta modo local, su `GameModule` exporta `crearSesionLocal()`.
- Detalle completo: `docs/arquitectura/frontend.md`.
- Estado de UI local (hover, animaciones) en el componente; estado de partida solo desde el servidor.

## 2D / 3D

- 3D: react-three-fiber (+ drei). 2D rápido: PixiJS.
- La simulación y la animación por frame corren en el loop del motor gráfico
  (`useFrame`, ticker), nunca con `setState` en cada frame.
- Assets pesados desde el CDN de assets, cargados al entrar al juego, con pantalla de carga.
- Liberar recursos (geometrías, texturas) al desmontar.

## Diseño (ADR 0017)

- Estilos con Tailwind; componentes base de shadcn/ui copiados en `packages/ui` y adaptados a los tokens.

- Colores, tipografía, espaciado, radios y duraciones de animación salen de
  los tokens de `packages/ui`. Nada de colores sueltos en un juego.
- Un juego puede tener tema propio, pero construido sobre los tokens.
- Mobile first: botones táctiles grandes, uso con una mano.

## Accesibilidad y seguridad

- Elementos interactivos accesibles por teclado, con roles y labels.
- Nunca `dangerouslySetInnerHTML` con contenido de jugadores.

## Tests

- Componentes con Testing Library; pantallas de juego con estado falso, sin servidor.
- Flujos completos (crear sala, jugar) con Playwright.
