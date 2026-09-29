import { afterEach, describe, expect, test, vi } from "vitest";
import { act, render, screen } from "@testing-library/react";
import { useState } from "react";
import { LeaveRoundFade } from "../components/LeaveRoundFade";

type FakeAnim = { onfinish: (() => void) | null; cancel: () => void };

function mockAnimate() {
  const anims: FakeAnim[] = [];
  HTMLElement.prototype.animate = vi.fn(() => {
    const anim: FakeAnim = { onfinish: null, cancel: vi.fn() };
    anims.push(anim);
    return anim as unknown as Animation;
  });
  return anims;
}

function Counter() {
  const [n, setN] = useState(0);
  return <button onClick={() => setN(n + 1)}>clicks {n}</button>;
}

afterEach(() => {
  // @ts-expect-error — jsdom no trae Web Animations; se agrega y se saca por test.
  delete HTMLElement.prototype.animate;
});

describe("LeaveRoundFade", () => {
  test("keeps the game on screen while it fades out, then shows the lobby", () => {
    const anims = mockAnimate();
    const { rerender } = render(<LeaveRoundFade screenKey="round">partida</LeaveRoundFade>);
    rerender(<LeaveRoundFade screenKey="lobby">lobby</LeaveRoundFade>);
    expect(screen.getByText("partida")).toBeInTheDocument();
    expect(anims).toHaveLength(1);

    act(() => anims[0]!.onfinish?.());
    expect(screen.getByText("lobby")).toBeInTheDocument();
    expect(screen.queryByText("partida")).not.toBeInTheDocument();
  });

  test("swaps right away without Web Animations", () => {
    const { rerender } = render(<LeaveRoundFade screenKey="round">partida</LeaveRoundFade>);
    rerender(<LeaveRoundFade screenKey="group">grupo</LeaveRoundFade>);
    expect(screen.getByText("grupo")).toBeInTheDocument();
  });

  test("doesn't animate entering the game nor remount between shell screens", () => {
    const anims = mockAnimate();
    const { rerender } = render(
      <LeaveRoundFade screenKey="menu">
        <Counter />
      </LeaveRoundFade>,
    );
    act(() => screen.getByRole("button").click());
    rerender(
      <LeaveRoundFade screenKey="create">
        <Counter />
      </LeaveRoundFade>,
    );
    expect(screen.getByRole("button")).toHaveTextContent("clicks 1");

    rerender(<LeaveRoundFade screenKey="round">partida</LeaveRoundFade>);
    expect(screen.getByText("partida")).toBeInTheDocument();
    expect(anims).toHaveLength(0);
  });
});
