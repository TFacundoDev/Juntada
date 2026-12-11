# 0024 — Arquitectura de un juego en el frontend

- **Estado:** Aceptado
- **Fecha:** 2026-12-11

## Contexto

Vamos a tener decenas de juegos (simples, 2D y 3D). Los ADRs 0018 y 0021
definen la sesión y la app, pero no cómo se organiza un juego por dentro ni
qué pantallas son de la plataforma y cuáles del juego. Sin esto, cada juego
reinventaría el lobby, la revancha y la forma de leer la sesión.

## Decisión

**1. Contrato `GameModule` único** (reemplaza las versiones anteriores de los docs):

```ts
interface GameModule<Vista, Accion, Config = void> {
  id: string;
  meta: { nombre: string; jugadores: [min: number, max: number]; tipo: "simple" | "2d" | "3d" };
  Juego: React.ComponentType<{ sesion: GameSession<Vista, Accion> }>;
  motor?: Motor;                                         // si está, el juego tiene modo local
  Config?: React.ComponentType<ConfigProps<Config>>;     // opciones del juego en el lobby
  tema?: TemaJuego;
  assets?: string[];                                     // a precargar antes de entrar
}
```

La web arma la sesión local con `crearSesionLocal(modulo.motor)` (ADR 0018).

**2. Plataforma vs. juego:**

| Plataforma (`apps/web/features/salas` + `game-kit`) | Juego (`packages/games/<juego>`) |
| --- | --- |
| Lobby, código, jugadores, listo / no listo | Las fases de la partida y su pantalla final |
| Reconexión, "pasá el celular", revancha, salir | Su formulario `Config`, que la plataforma muestra en el lobby |

**3. Estructura interna:**

```
packages/games/<juego>/src/
├── index.ts        GameModule
├── Juego.tsx       elige la pantalla según vista.fase (patrón State)
├── fases/          una pantalla por fase del motor
├── componentes/    presentacionales: solo props, no conocen la sesión
├── hooks/          useAcciones (enviar tipado) y selectores de la vista
├── escena/         solo 2D/3D: canvas y loop del motor gráfico
└── tema.ts
```

- Solo `Juego.tsx` y `fases/` leen la sesión, con `useVista(sesion)` de
  `game-kit` (basado en `useSyncExternalStore`).
- Las acciones se envían con funciones tipadas desde `packages/protocol`
  (`useAcciones().jugar(celda)`), nunca con objetos armados a mano.
- En 2D/3D, React maneja menús y HUD; la escena corre en su propio loop.

## Alternativas consideradas

- **Cada juego con estructura libre** — rápido al principio, imposible de mantener con decenas de juegos.
- **Cada juego con su lobby** — duplica pantallas y comportamientos (reconexión, revancha).
- **`crearSesionLocal` exportado por cada juego** — repite lo que ya hace `game-kit`.

## Consecuencias

- Positivas: todos los juegos se leen igual; los componentes se testean y se ven en mockups sin servidor; el modo local depende de un solo campo.
- Negativas: un juego con un flujo muy distinto (sin lobby, por ejemplo) necesita extender el contrato con un ADR.
