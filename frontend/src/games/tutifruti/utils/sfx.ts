// Sonidos de Tutifruti, sintetizados con Web Audio (sin archivos), portados
// tal cual de `sfx` en docs/referencias/tutifruti-referencia-v2.html. Cada
// uno solo agenda nodos en el contexto que recibe, a partir de `t` — sin
// estado propio: useTutifrutiSfx es dueño del contexto, del silencio y del
// manejo de errores. Las primitivas vienen de game-kit/audio/synth.

import { envelope, noiseBuffer, noiseBurst, sweep, tone } from "../../../components/game-kit/audio/synth";

export type TutifrutiSfxName =
  "tick" | "whoosh" | "reveal" | "key" | "good" | "bad" | "beat" | "slam" | "pop" | "page" | "stampOk" | "stampNo" | "count" | "fanfare";

/** `pitch` solo lo usa "tick": la ruleta lo sube a medida que desacelera. */
type Synth = (ac: AudioContext, t: number, pitch: number) => void;

// Ruido filtrado cuya frecuencia de corte se mueve por `stops` ([segundo, Hz]).
function movingNoise(
  ac: AudioContext,
  t: number,
  seconds: number,
  type: BiquadFilterType,
  stops: [number, number][],
  peak: number,
  q?: number,
) {
  const source = ac.createBufferSource();
  source.buffer = noiseBuffer(ac, seconds);
  const filter = ac.createBiquadFilter();
  filter.type = type;
  if (q !== undefined) filter.Q.value = q;
  const [[, first], ...rest] = stops;
  filter.frequency.setValueAtTime(first, t);
  rest.forEach(([at, hz]) => filter.frequency.exponentialRampToValueAtTime(hz, t + at));
  const gain = ac.createGain();
  envelope(gain, t, peak, seconds);
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start(t);
}

const notes = (ac: AudioContext, t: number, freqs: number[], step: number, seconds: number, peak: number, offset = 0) =>
  freqs.forEach((f, i) => tone(ac, t + offset + i * step, f, seconds, "triangle", peak));

const SYNTHS: Record<TutifrutiSfxName, Synth> = {
  tick: (ac, t, pitch) => tone(ac, t, 900 * pitch, 0.04, "square", 0.05),
  whoosh: (ac, t) =>
    movingNoise(
      ac,
      t,
      1.2,
      "bandpass",
      [
        [0, 300],
        [0.5, 3000],
        [1.2, 400],
      ],
      0.18,
      1.2,
    ),
  reveal: (ac, t) => {
    sweep(ac, t, "sine", 120, 40, 0.35, 0.7, 0.45, 0.5);
    notes(ac, t, [523, 659, 784, 1047], 0.06, 0.5, 0.09, 0.05);
  },
  key: (ac, t) => tone(ac, t, 1400 + Math.random() * 400, 0.02, "triangle", 0.025),
  good: (ac, t) => {
    tone(ac, t, 660, 0.09, "sine", 0.1);
    tone(ac, t + 0.07, 990, 0.14, "sine", 0.1);
  },
  bad: (ac, t) => tone(ac, t, 140, 0.16, "square", 0.07),
  beat: (ac, t) => tone(ac, t, 70, 0.16, "sine", 0.45),
  slam: (ac, t) => {
    movingNoise(
      ac,
      t,
      0.5,
      "lowpass",
      [
        [0, 2500],
        [0.4, 150],
      ],
      0.8,
    );
    sweep(ac, t, "sine", 90, 35, 0.3, 0.9, 0.4, 0.45);
  },
  pop: (ac, t) => tone(ac, t, 500 + Math.random() * 300, 0.06, "sine", 0.07),
  page: (ac, t) => noiseBurst(ac, t, 2200, 0.12, 0.12, "highpass"),
  stampOk: (ac, t) => {
    tone(ac, t, 880, 0.08, "triangle", 0.09);
    tone(ac, t + 0.05, 1320, 0.12, "triangle", 0.07);
  },
  stampNo: (ac, t) => noiseBurst(ac, t, 500, 0.12, 0.35, "bandpass"),
  count: (ac, t) => tone(ac, t, 1200 + Math.random() * 200, 0.025, "square", 0.025),
  fanfare: (ac, t) => notes(ac, t, [523, 659, 784, 1047, 784, 1047], 0.09, 0.22, 0.1),
};

export function playTutifrutiSfx(ac: AudioContext, name: TutifrutiSfxName, pitch = 1): void {
  SYNTHS[name](ac, ac.currentTime, pitch);
}

export const TUTIFRUTI_SFX_NAMES = Object.keys(SYNTHS) as TutifrutiSfxName[];
