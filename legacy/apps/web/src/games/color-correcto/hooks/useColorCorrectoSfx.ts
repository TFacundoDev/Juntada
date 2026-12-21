import { useEffect, useMemo, useRef } from "react";
import type { Hsl } from "@juntada/color-correcto-scoring";
import { useGameAudio, vibrate } from "../../../components/game-kit/hooks/useGameAudio";
import { playColorCorrectoSfx, startDrone, stopDrone, updateDrone, type ColorCorrectoSfxName, type Drone } from "../utils/sfx";

// Sonido y vibración de Color Correcto por dispositivo: el desbloqueo tras un
// gesto, el silencio recordado y la vibración vienen de game-kit
// (useGameAudio); acá se enchufan los sonidos propios y el zumbido que sigue
// al color mientras se arrastra un deslizador.
const KEY = "impostorgame:color-correcto:muted";

export interface ColorCorrectoSfx {
  muted: boolean;
  toggleMuted: () => void;
  /** `score` solo afecta a "verdict" (el acorde depende de la nota). */
  play: (name: ColorCorrectoSfxName, score?: number) => void;
  /** Arranca el zumbido (no hace nada si ya suena o si está en silencio). */
  droneStart: (color: Hsl) => void;
  droneUpdate: (color: Hsl) => void;
  droneStop: () => void;
  vibrate: (pattern: number | number[]) => void;
}

interface ActiveDrone {
  ac: AudioContext;
  drone: Drone;
}

export function useColorCorrectoSfx(): ColorCorrectoSfx {
  const audio = useGameAudio(KEY);
  // useGameAudio devuelve funciones nuevas en cada render: se leen desde un
  // ref para que el objeto de abajo solo cambie cuando cambia el silencio.
  const audioRef = useRef(audio);
  useEffect(() => {
    audioRef.current = audio;
  });
  const droneRef = useRef<ActiveDrone | null>(null);
  const { muted } = audio;

  // Silenciar corta el zumbido en el acto, y también desmontar el juego.
  useEffect(() => {
    if (muted) silenceDrone(droneRef);
  }, [muted]);
  useEffect(() => () => silenceDrone(droneRef), []);

  // Memoizado: los efectos que dependen de `sfx` (cuentas, relojes, rivales)
  // no tienen que volver a correr en cada movimiento de un deslizador.
  return useMemo(
    () => ({
      muted,
      toggleMuted: () => audioRef.current.toggleMuted(),
      play: (name: ColorCorrectoSfxName, score?: number) => audioRef.current.play(ac => playColorCorrectoSfx(ac, name, score)),
      droneStart: (color: Hsl) => {
        if (droneRef.current) return;
        audioRef.current.play(ac => {
          droneRef.current = { ac, drone: startDrone(ac, color) };
        });
      },
      droneUpdate: (color: Hsl) => {
        const active = droneRef.current;
        if (!active) return;
        try {
          updateDrone(active.ac, active.drone, color);
        } catch {
          /* un sonido que falla nunca rompe el juego */
        }
      },
      droneStop: () => silenceDrone(droneRef),
      vibrate,
    }),
    [muted],
  );
}

function silenceDrone(ref: { current: ActiveDrone | null }): void {
  const active = ref.current;
  if (!active) return;
  ref.current = null;
  try {
    stopDrone(active.ac, active.drone);
  } catch {
    /* el contexto ya pudo haberse cerrado */
  }
}
