import { useEffect, useMemo, useRef } from "react";
import { useGameAudio, vibrate } from "../../../components/game-kit/hooks/useGameAudio";
import { playTutifrutiSfx, type TutifrutiSfxName } from "../utils/sfx";

// Sonido y vibración de Tutifruti por dispositivo: el desbloqueo tras un
// gesto, el silencio recordado y la vibración vienen de game-kit
// (useGameAudio); acá solo se enchufan los sintetizadores propios del juego.
const KEY = "impostorgame:tutifruti:muted";

export interface TutifrutiSfx {
  muted: boolean;
  toggleMuted: () => void;
  /** `pitch` solo afecta a "tick" (la ruleta lo sube mientras frena). */
  play: (name: TutifrutiSfxName, pitch?: number) => void;
  vibrate: (pattern: number | number[]) => void;
}

export function useTutifrutiSfx(): TutifrutiSfx {
  const audio = useGameAudio(KEY);
  // useGameAudio devuelve funciones nuevas en cada render: se leen desde un
  // ref para que el objeto de abajo solo cambie cuando cambia el silencio.
  const audioRef = useRef(audio);
  useEffect(() => {
    audioRef.current = audio;
  });
  const { muted } = audio;
  // Memoizado: los efectos que dependen de `sfx` (reloj, tipeo, votos) no
  // tienen que volver a correr en cada tick o tecla.
  return useMemo(
    () => ({
      muted,
      toggleMuted: () => audioRef.current.toggleMuted(),
      play: (name: TutifrutiSfxName, pitch?: number) => audioRef.current.play(ac => playTutifrutiSfx(ac, name, pitch)),
      vibrate,
    }),
    [muted],
  );
}
