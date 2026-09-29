import { describe, expect, it } from "vitest";
import { render } from "@testing-library/react";
import { LETTERS } from "@juntada/tutifruti-data";
import { LetterBackdrop } from "../components/LetterBackdrop";

describe("LetterBackdrop", () => {
  it("renders 18 decorative letters hidden from screen readers", () => {
    const { container } = render(<LetterBackdrop />);
    const layer = container.firstElementChild!;
    expect(layer.getAttribute("aria-hidden")).toBe("true");
    const letters = [...layer.querySelectorAll("span")];
    expect(letters).toHaveLength(18);
    letters.forEach(l => expect(LETTERS).toContain(l.textContent));
  });

  it("keeps the same letters across re-renders", () => {
    const { container, rerender } = render(<LetterBackdrop />);
    const before = container.textContent;
    rerender(<LetterBackdrop />);
    expect(container.textContent).toBe(before);
  });

  it("stays still with reduced motion", () => {
    const { container } = render(<LetterBackdrop />);
    expect(container.querySelector("span")!.className).toContain("motion-reduce:animate-none");
  });
});
