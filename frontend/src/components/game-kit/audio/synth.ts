// Web Audio building blocks shared by the games whose sounds are synthesized
// from their v2 reference (rayado-libre, tutifruti): both references use the
// exact same tone/noise/envelope shapes, so each game only keeps its own list
// of sounds. They only schedule nodes on the context they receive, starting
// at `t` — no state; the game's useGameAudio wrapper owns context, muting and
// error handling.

/** Short attack, exponential decay — the shape almost every sound uses. */
export function envelope(gain: GainNode, t: number, peak: number, seconds: number): void {
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(peak, t + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + seconds);
}

export function noiseBuffer(ac: AudioContext, seconds: number): AudioBuffer {
  const buffer = ac.createBuffer(1, Math.floor(ac.sampleRate * seconds), ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

export function tone(ac: AudioContext, t: number, freq: number, seconds: number, type: OscillatorType, peak: number): void {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  envelope(gain, t, peak, seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + seconds + 0.02);
}

export function noiseBurst(
  ac: AudioContext,
  t: number,
  freq: number,
  seconds: number,
  peak: number,
  type: BiquadFilterType = "bandpass",
): void {
  const source = ac.createBufferSource();
  source.buffer = noiseBuffer(ac, seconds);
  const filter = ac.createBiquadFilter();
  filter.type = type;
  filter.frequency.value = freq;
  const gain = ac.createGain();
  envelope(gain, t, peak, seconds);
  source.connect(filter).connect(gain).connect(ac.destination);
  source.start(t);
}

/** Frequency glide (from → to in `glide` seconds). */
export function sweep(
  ac: AudioContext,
  t: number,
  type: OscillatorType,
  from: number,
  to: number,
  glide: number,
  peak: number,
  seconds: number,
  stopAfter: number,
): void {
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + glide);
  envelope(gain, t, peak, seconds);
  osc.connect(gain).connect(ac.destination);
  osc.start(t);
  osc.stop(t + stopAfter);
}
