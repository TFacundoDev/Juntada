# Arquitectura del frontend

Resumen de cómo está pensado `apps/web` y los packages de UI. Decisiones en
ADR 0008 (Next), 0017 (estilos), 0018 (sesión), 0019 (salas), 0020 (app instalable) y 0021 (features y estado).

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

## Contrato de cada juego

```ts
interface GameModule {
  id: string;
  meta: { nombre; jugadores: [min, max]; tipo: "simple" | "2d" | "3d"; modos: ("online" | "local")[] };
  Juego: React.ComponentType<{ sesion: GameSession<Vista, Accion> }>;
  crearSesionLocal?: () => GameSession<Vista, Accion>;   // si soporta modo local
  tema?: TemaJuego;
}
```

Agregar un juego es crear su package y registrarlo; el resto de la app no cambia.

## Estado

- Datos de la api: TanStack Query.
- Partida: GameSession.
- URL: parámetros de ruta.
- UI: useState / Context. Sin librería de estado global salvo ADR.

## Reglas

- Todo es componente de servidor salvo lo que necesite estado o eventos.
- Cada juego se carga con `next/dynamic` solo cuando se entra a jugarlo.
- 2D/3D: el loop del motor gráfico (react-three-fiber, PixiJS) corre fuera de React.
- Estilos solo con tokens; componentes base de shadcn en `packages/ui`.
- Instalable como PWA; escritorio y tiendas envolviendo la misma web (ADR 0020).
