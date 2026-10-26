import { vi } from "vitest";
import { render, type RenderResult } from "@testing-library/react";
import type { ReactElement, ReactNode } from "react";
import { ColorCorrectoSfxContext } from "../hooks/colorCorrectoSfxContext";
import type { ColorCorrectoSfx } from "../hooks/useColorCorrectoSfx";

export function fakeSfx(): ColorCorrectoSfx {
  return {
    muted: false,
    toggleMuted: vi.fn(),
    play: vi.fn(),
    droneStart: vi.fn(),
    droneUpdate: vi.fn(),
    droneStop: vi.fn(),
    vibrate: vi.fn(),
  };
}

/** Renderiza con un sonido falso en el contexto, para verificar qué suena. */
export function renderWithSfx(ui: ReactElement, sfx = fakeSfx()): RenderResult & { sfx: ColorCorrectoSfx } {
  const wrap = (node: ReactNode) => <ColorCorrectoSfxContext.Provider value={sfx}>{node}</ColorCorrectoSfxContext.Provider>;
  const result = render(wrap(ui));
  return { ...result, sfx, rerender: (next: ReactNode) => result.rerender(wrap(next)) };
}
