import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import { useColorCorrectoSfx } from "../hooks/useColorCorrectoSfx";
import { droneCutoff, droneFrequency, verdictChord, type ColorCorrectoSfxName } from "../utils/sfx";

const oscStarts = vi.fn();
const oscStops = vi.fn();
const noiseStarts = vi.fn();
const frequencyTargets = vi.fn();

const param = () => ({
  value: 0,
  setValueAtTime: vi.fn(),
  exponentialRampToValueAtTime: vi.fn(),
  setTargetAtTime: vi.fn(),
});

// Just enough of a running AudioContext for every sound the game makes.
class FakeAudioContext {
  state = "running";
  currentTime = 0;
  sampleRate = 8000;
  destination = {};
  resume = vi.fn(async () => {});
  close = vi.fn(async () => {});
  createOscillator = () => ({
    type: "",
    frequency: { ...param(), setTargetAtTime: frequencyTargets },
    connect: (t: unknown) => t,
    start: oscStarts,
    stop: oscStops,
  });
  createGain = () => ({ gain: param(), connect: (t: unknown) => t });
  createBiquadFilter = () => ({ type: "", frequency: param(), connect: (t: unknown) => t });
  createBuffer = (_channels: number, length: number) => ({ getChannelData: () => new Float32Array(length) });
  createBufferSource = () => ({ buffer: null, connect: (t: unknown) => t, start: noiseStarts });
}

const ALL: ColorCorrectoSfxName[] = ["pad", "hide", "tick", "confirm", "pop", "count", "verdict", "whoosh", "fanfare"];

describe("useColorCorrectoSfx", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.clearAllMocks();
    vi.stubGlobal("AudioContext", FakeAudioContext);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it.each(ALL)("plays %s", name => {
    const { result } = renderHook(() => useColorCorrectoSfx());
    result.current.play(name, 9.5);
    expect(oscStarts.mock.calls.length + noiseStarts.mock.calls.length).toBeGreaterThan(0);
  });

  it("plays one note per chord tone in the verdict", () => {
    const { result } = renderHook(() => useColorCorrectoSfx());
    result.current.play("verdict", 9.2);
    expect(oscStarts).toHaveBeenCalledTimes(4);
    oscStarts.mockClear();
    result.current.play("verdict", 2);
    expect(oscStarts).toHaveBeenCalledTimes(2);
  });

  it("stays silent while muted and remembers it under Color Correcto's own key", () => {
    const { result } = renderHook(() => useColorCorrectoSfx());
    act(() => result.current.toggleMuted());
    expect(result.current.muted).toBe(true);
    expect(localStorage.getItem("impostorgame:color-correcto:muted")).toBe("1");
    result.current.play("pad");
    result.current.droneStart({ h: 0, s: 50, l: 50 });
    expect(oscStarts).not.toHaveBeenCalled();
  });

  it("starts the drone once, follows the color and stops it", () => {
    const { result } = renderHook(() => useColorCorrectoSfx());
    result.current.droneStart({ h: 0, s: 50, l: 50 });
    result.current.droneStart({ h: 0, s: 50, l: 50 });
    expect(oscStarts).toHaveBeenCalledTimes(1);

    result.current.droneUpdate({ h: 180, s: 50, l: 50 });
    expect(frequencyTargets).toHaveBeenLastCalledWith(droneFrequency(180), 0, 0.03);

    result.current.droneStop();
    expect(oscStops).toHaveBeenCalledTimes(1);
    frequencyTargets.mockClear();
    result.current.droneUpdate({ h: 90, s: 50, l: 50 });
    expect(frequencyTargets).not.toHaveBeenCalled();
  });

  it("cuts the drone when muting and when unmounting", () => {
    const { result, unmount } = renderHook(() => useColorCorrectoSfx());
    result.current.droneStart({ h: 0, s: 50, l: 50 });
    act(() => result.current.toggleMuted());
    expect(oscStops).toHaveBeenCalledTimes(1);

    act(() => result.current.toggleMuted());
    result.current.droneStart({ h: 0, s: 50, l: 50 });
    unmount();
    expect(oscStops).toHaveBeenCalledTimes(2);
  });

  it("keeps the same object between renders while the mute doesn't change", () => {
    const { result, rerender } = renderHook(() => useColorCorrectoSfx());
    const first = result.current;
    rerender();
    expect(result.current).toBe(first);
  });
});

describe("sfx helpers", () => {
  it("builds the verdict chord from the score", () => {
    expect(verdictChord(9)).toEqual([523, 659, 784, 1047]);
    expect(verdictChord(7)).toEqual([523, 659, 784]);
    expect(verdictChord(4)).toEqual([392, 440]);
    expect(verdictChord(3.99)).toEqual([311, 262]);
  });

  it("raises the drone an octave every 180° of hue and brightens it with lightness", () => {
    expect(droneFrequency(0)).toBe(196);
    expect(droneFrequency(180)).toBe(392);
    expect(droneCutoff(0)).toBe(300);
    expect(droneCutoff(100)).toBe(4300);
  });
});
