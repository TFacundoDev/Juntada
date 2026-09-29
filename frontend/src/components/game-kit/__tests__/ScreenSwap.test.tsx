import { afterEach, describe, expect, test, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { ScreenSwap, useScreenLeaving, type ScreenSwapTiming } from "../ScreenSwap";

const T: ScreenSwapTiming = { outMs: 200, outShiftPx: 10, inMs: 300, inShiftPx: 14, inEasing: "ease" };

afterEach(() => {
  // @ts-expect-error — jsdom no trae Web Animations; se agrega y se saca por test.
  delete HTMLElement.prototype.animate;
});

describe("ScreenSwap", () => {
  test("without Web Animations the new screen replaces the old one right away", () => {
    const { rerender } = render(
      <ScreenSwap timing={T} screenKey="a">
        vieja
      </ScreenSwap>,
    );
    rerender(
      <ScreenSwap timing={T} screenKey="b">
        nueva
      </ScreenSwap>,
    );
    expect(screen.getByText("nueva")).toBeInTheDocument();
    expect(screen.queryByText("vieja")).not.toBeInTheDocument();
  });

  test("with Web Animations the old screen stays while it leaves, then the new one comes in", () => {
    const outs: { onfinish: (() => void) | null }[] = [];
    const animate = vi.fn((keyframes: Keyframe[]) => {
      const anim = { onfinish: null as (() => void) | null, cancel: vi.fn() };
      // La salida termina en opacidad 0; la entrada arranca ahí.
      if (keyframes[1]?.opacity === 0) outs.push(anim);
      return anim as unknown as Animation;
    });
    HTMLElement.prototype.animate = animate;

    const { rerender } = render(
      <ScreenSwap timing={T} screenKey="a">
        vieja
      </ScreenSwap>,
    );
    rerender(
      <ScreenSwap timing={T} screenKey="b">
        nueva
      </ScreenSwap>,
    );
    expect(screen.getByText("vieja")).toBeInTheDocument();
    expect(outs).toHaveLength(1);

    act(() => outs[0].onfinish?.());
    expect(screen.getByText("nueva")).toBeInTheDocument();
    expect(screen.queryByText("vieja")).not.toBeInTheDocument();
    // La nueva entra desde abajo (translateY 14px), 300ms.
    expect(animate).toHaveBeenLastCalledWith(
      [expect.objectContaining({ transform: "translateY(14px)" }), expect.anything()],
      expect.objectContaining({ duration: 300 }),
    );
  });

  test("scales the screens when the timing asks for it and tells the leaving screen it's going", () => {
    const outs: { onfinish: (() => void) | null }[] = [];
    const animate = vi.fn((keyframes: Keyframe[]) => {
      const anim = { onfinish: null as (() => void) | null, cancel: vi.fn() };
      if (keyframes[1]?.opacity === 0) outs.push(anim);
      return anim as unknown as Animation;
    });
    HTMLElement.prototype.animate = animate;
    const scaled: ScreenSwapTiming = { ...T, outScale: 0.96, inScale: 0.9 };
    function Leaving({ label }: { label: string }) {
      return <p>{useScreenLeaving() ? `${label} saliendo` : label}</p>;
    }

    const { rerender } = render(
      <ScreenSwap timing={scaled} screenKey="a">
        <Leaving label="vieja" />
      </ScreenSwap>,
    );
    expect(screen.getByText("vieja")).toBeInTheDocument();
    rerender(
      <ScreenSwap timing={scaled} screenKey="b">
        <Leaving label="nueva" />
      </ScreenSwap>,
    );
    expect(screen.getByText("vieja saliendo")).toBeInTheDocument();
    expect(animate).toHaveBeenLastCalledWith(
      [expect.anything(), expect.objectContaining({ transform: "translateY(-10px) scale(0.96)" })],
      expect.anything(),
    );

    act(() => outs[0].onfinish?.());
    expect(screen.getByText("nueva")).toBeInTheDocument();
    expect(animate).toHaveBeenLastCalledWith(
      [expect.objectContaining({ transform: "translateY(14px) scale(0.9)" }), expect.anything()],
      expect.anything(),
    );
  });
});
