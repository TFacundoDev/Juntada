import { noiseBuffer } from "../../../components/game-kit/audio/synth";
import type { Hsl } from "@juntada/color-correcto-scoring";

// Sonidos de docs/referencias/color-correcto-referencia-v2.html, sintetizados
// con Web Audio. La envolvente sube en 10 ms (la de game-kit/audio/synth sube
// en 6 ms), así que tono y envolvente son propios; el ruido blanco sí se
// reusa del kit.

export type ColorCorrectoSfxName = "pad" | "hide" | "tick" | "confirm" | "pop" | "count" | "verdict" | "whoosh" | "fanfare";

function envelope(gain: GainNode, t: number, peak: number, seconds: number): void {
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
}

function tone(ac: AudioContext, freq: number, seconds: number, type: OscillatorType, peak: number, delay = 0): void {
  const t = ac.currentTime + delay;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  envelope(gain, t, peak, seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

/** Acorde del veredicto: más notas y más agudo cuanto mejor la nota. */
export function verdictChord(score: number): number[] {
  if (score >= 9) return [523, 659, 784, 1047];
  if (score >= 7) return [523, 659, 784];
  if (score >= 4) return [392, 440];
  return [311, 262];
}

const FANFARE = [523, 659, 784, 1047, 784, 1047];

/** `score` solo lo usa "verdict". */
export function playColorCorrectoSfx(ac: AudioContext, name: ColorCorrectoSfxName, score = 0): void {
  switch (name) {
    case "pad":
      [261.6, 329.6, 392, 523.3].forEach((f, i) => tone(ac, f, 2.6, "sine", 0.05, i * 0.04));
      return;
    case "hide": {
      const t = ac.currentTime;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.frequency.setValueAtTime(700, t);
      osc.frequency.exponentialRampToValueAtTime(140, t + 0.7);
      envelope(gain, t, 0.08, 0.8);
      osc.connect(gain).connect(ac.destination);
      osc.start(t);
      osc.stop(t + 0.85);
      return;
    }
    case "tick":
      tone(ac, 1100, 0.03, "square", 0.03);
      return;
    case "confirm":
      tone(ac, 784, 0.12, "triangle", 0.1);
      tone(ac, 1175, 0.2, "triangle", 0.09, 0.08);
      return;
    case "pop":
      tone(ac, 520 + Math.random() * 200, 0.07, "sine", 0.07);
      return;
    case "count":
      tone(ac, 1200 + Math.random() * 300, 0.02, "square", 0.02);
      return;
    case "verdict":
      verdictChord(score).forEach((f, i) => tone(ac, f, 0.3, "triangle", 0.1, i * 0.08));
      return;
    case "whoosh": {
      const t = ac.currentTime;
      const source = ac.createBufferSource();
      source.buffer = noiseBuffer(ac, 0.5);
      const filter = ac.createBiquadFilter();
      filter.type = "bandpass";
      filter.frequency.setValueAtTime(400, t);
      filter.frequency.exponentialRampToValueAtTime(2800, t + 0.4);
      const gain = ac.createGain();
      envelope(gain, t, 0.12, 0.5);
      source.connect(filter).connect(gain).connect(ac.destination);
      source.start(t);
      return;
    }
    case "fanfare":
      FANFARE.forEach((f, i) => tone(ac, f, 0.22, "triangle", 0.1, i * 0.09));
      return;
  }
}

// ─── Zumbido mientras arrastrás: la altura sigue al tono y el timbre al brillo ───

export interface Drone {
  osc: OscillatorNode;
  filter: BiquadFilterNode;
  gain: GainNode;
}

/** Hz del zumbido: una octava por cada 180° de tono, desde 196 Hz (sol). */
export function droneFrequency(h: number): number {
  return 196 * Math.pow(2, h / 180);
}

/** Corte del filtro: más brillo, más agudo el timbre. */
export function droneCutoff(l: number): number {
  return 300 + l * 40;
}

export function startDrone(ac: AudioContext, color: Hsl): Drone {
  const osc = ac.createOscillator();
  const filter = ac.createBiquadFilter();
  const gain = ac.createGain();
  osc.type = "triangle";
  filter.type = "lowpass";
  gain.gain.value = 0;
  osc.connect(filter).connect(gain).connect(ac.destination);
  osc.start();
  gain.gain.setTargetAtTime(0.045, ac.currentTime, 0.05);
  const drone = { osc, filter, gain };
  updateDrone(ac, drone, color);
  return drone;
}

export function updateDrone(ac: AudioContext, drone: Drone, { h, l }: Hsl): void {
  const t = ac.currentTime;
  drone.osc.frequency.setTargetAtTime(droneFrequency(h), t, 0.03);
  drone.filter.frequency.setTargetAtTime(droneCutoff(l), t, 0.05);
}

export function stopDrone(ac: AudioContext, drone: Drone): void {
  drone.gain.gain.setTargetAtTime(0, ac.currentTime, 0.06);
  // Deja que el volumen baje antes de cortar, como la referencia (300 ms).
  drone.osc.stop(ac.currentTime + 0.3);
}
