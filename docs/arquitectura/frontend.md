# Arquitectura del frontend

Resumen de cómo está pensado `apps/web` y los packages de UI. Decisiones en
ADR 0008 (Next), 0017 (estilos), 0018 (sesión), 0019 (salas), 0020 (app instalable), 0021 (features y estado), 0024 (juegos) y 0025 (CSS).

## Capas

```
apps/web (Next.js App Router)
├── app/(landing)/        páginas públicas, renderizadas en servidor (SEO)
├── app/(juego)/          la app: lobby, salas, partida — componentes de cliente
│   ├── jugar/            elegir juego y modo (privada, pública, local)
│   ├── salas/            buscador de salas públicas
│   └── sala/[codigo]/    sala y partida
├── src/features/<feature>/  componentes, hooks y api.ts de cada feature; se importa solo su index.ts
├── src/lib/              cliente http tipado, config
└── src/realtime/         adaptador online de GameSession (cliente de Colyseus)

packages/
├── games/<juego>/        UI de cada juego, exporta un GameModule; carga diferida
├── game-kit/             piezas comunes de juego + GameSession + sesión local
├── ui/                   sistema de diseño: tokens Tailwind + componentes shadcn
└── protocol/             tipos compartidos (mensajes, interfaz Motor)
```

## Cómo fluye una partida

```
UI del juego ──usa──▶ GameSession ◀── implementada por ──┬── Online: Colyseus (apps/web)
 (packages/games)      (game-kit)                         └── Local: motor en el navegador (game-kit)
```

La UI recibe `vista` (solo lo que ese jugador puede ver) y llama a `enviar(accion)`.
Nunca decide reglas ni información secreta.

## Contrato y estructura de cada juego (ADR 0024)

```ts
interface GameModule<Vista, Accion, Config = void> {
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
├── index.ts        GameModule
├── Juego.tsx       elige la pantalla según vista.fase
├── fases/          una pantalla por fase del motor
├── componentes/    presentacionales (solo props)
├── hooks/          useAcciones y selectores
├── escena/         solo 2D/3D
└── tema.ts
```

La plataforma (lobby, reconexión, "pasá el celular", revancha) es de
`features/salas` y `game-kit`; el juego solo dibuja la partida.

```
componente ─onClick─▶ useAcciones.jugar(celda) ─▶ sesion.enviar ─▶ motor (servidor o local)
     ▲                                                                   │
     └──── props ◀── fase ◀── Juego.tsx ◀── useVista ◀── nueva vista ◀───┘
```

Agregar un juego es crear su package y registrarlo; el resto de la app no cambia.

## Estilos (ADR 0017 y 0025)

Tailwind por defecto. Tokens en el `@theme` de `packages/ui`; variantes con
`cva` + `cn()`; valores dinámicos con variables CSS; keyframes, selectores
complejos o estilos de terceros en un CSS Module junto al componente. Nunca
colores ni tamaños sueltos.

## Estado

- Datos de la api: TanStack Query.
- Partida: GameSession.
- URL: parámetros de ruta.
- UI: useState / Context. Sin librería de estado global salvo ADR.

## Reglas

- Todo es componente de servidor salvo lo que necesite estado o eventos.
- Cada juego se carga con `next/dynamic` solo cuando se entra a jugarlo.
- 2D/3D: el loop del motor gráfico (react-three-fiber, PixiJS) corre fuera de React.
- Estilos solo con tokens; componentes base de shadcn en `packages/ui`; CSS solo en los casos del ADR 0025.
- Instalable como PWA; escritorio y tiendas envolviendo la misma web (ADR 0020).
