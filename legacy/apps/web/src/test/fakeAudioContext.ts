import { vi } from "vitest";

// jsdom has no Web Audio, so this stands in for just enough of it to check
// every synthesized sound schedules real nodes, starts at the right time and
// ends up wired to the speakers. Shared by each game's sfx test.
export function fakeAudioContext() {
  const started: number[] = [];
  const connectedToDestination: unknown[] = [];
  const oscillators: { frequency: { value: number } }[] = [];
  const destination = {};
  const param = () => ({ value: 0, setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn(), linearRampToValueAtTime: vi.fn() });
  const node = () => {
    const n = {
      frequency: param(),
      gain: param(),
      Q: param(),
      type: "",
      buffer: null as unknown,
      connect: (target: unknown) => {
        if (target === destination) connectedToDestination.push(n);
        return target;
      },
      start: (t: number) => started.push(t),
      stop: vi.fn(),
    };
    return n;
  };
  const ctx = {
    currentTime: 10,
    sampleRate: 8000,
    destination,
    createBuffer: (_c: number, length: number) => ({ getChannelData: () => new Float32Array(length) }),
    createBufferSource: node,
    createOscillator: () => {
      const osc = node();
      oscillators.push(osc);
      return osc;
    },
    createGain: node,
    createBiquadFilter: node,
  };
  return { ctx: ctx as unknown as AudioContext, started, connectedToDestination, oscillators };
}
