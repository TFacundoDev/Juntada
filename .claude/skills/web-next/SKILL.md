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

Cada juego sigue el ADR 0024 (detalle en `docs/arquitectura/frontend.md`):

```ts
export interface GameModule<Vista, Accion, Config = void> {
  id: string;
  meta: { nombre: string; jugadores: [min: number, max: number]; tipo: "simple" | "2d" | "3d" };
  Juego: React.ComponentType<{ sesion: GameSession<Vista, Accion> }>;
  motor?: Motor;                                      // si está, hay modo local
  Config?: React.ComponentType<ConfigProps<Config>>;  // opciones en el lobby
  tema?: TemaJuego;
  assets?: string[];
}
```

```
packages/games/<juego>/src/
├── index.ts  Juego.tsx  fases/  componentes/  hooks/  escena/ (2D/3D)  tema.ts
```

- El registro de juegos en web usa `next/dynamic(() => import("@juntada/game-x"), { ssr: false })`.
  Nunca importar un juego de forma estática.
- El juego solo dibuja la partida. Lobby, reconexión, "pasá el celular" y
  revancha son de la plataforma (`features/salas` + `game-kit`).
- `Juego.tsx` elige la pantalla según `vista.fase`. Solo `Juego.tsx` y `fases/`
  leen la sesión, con `useVista(sesion)` de `game-kit`; `componentes/` reciben props.
- Las acciones se envían con `useAcciones()` tipado desde `protocol`, nunca con objetos a mano.
- El juego nunca sabe si la partida es online o local ni abre conexiones propias.
  Modo local: la web llama `crearSesionLocal(modulo.motor)`.
- Estado de UI local (hover, animaciones) en el componente; estado de partida solo desde la sesión.

## 2D / 3D

- 3D: react-three-fiber (+ drei). 2D rápido: PixiJS.
- La simulación y la animación por frame corren en el loop del motor gráfico
  (`useFrame`, ticker), nunca con `setState` en cada frame.
- Assets pesados desde el CDN de assets, cargados al entrar al juego, con pantalla de carga.
- Liberar recursos (geometrías, texturas) al desmontar.

## Diseño (ADR 0017)

- Estilos con Tailwind; componentes base de shadcn/ui copiados en `packages/ui` y adaptados a los tokens.
- Salidas fuera de Tailwind, solo las del ADR 0025: tokens en `@theme`; variantes
  con `cva` + `cn()`; valores dinámicos con variables CSS (`style={{ "--x": v }}`);
  keyframes, selectores complejos o estilos de terceros en un CSS Module junto al
  componente. Sin `@apply` estilo BEM, sin `bg-[#...]`, sin CSS global fuera de `packages/ui`.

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
