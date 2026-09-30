import { describe, expect, it } from "vitest";
import { wheelPosition } from "../utils/wheel";

const close = ([x, y]: [number, number], [ex, ey]: [number, number]) => {
  expect(x).toBeCloseTo(ex, 6);
  expect(y).toBeCloseTo(ey, 6);
};

describe("wheelPosition", () => {
  it("puts unsaturated colors in the center", () => {
    close(wheelPosition({ h: 123, s: 0, l: 50 }, 200), [100, 100]);
  });

  it("maps hue to the angle, clockwise from the top, at 92% of the radius", () => {
    close(wheelPosition({ h: 0, s: 100, l: 50 }, 200), [100, 8]);
    close(wheelPosition({ h: 90, s: 100, l: 50 }, 200), [192, 100]);
    close(wheelPosition({ h: 180, s: 100, l: 50 }, 200), [100, 192]);
    close(wheelPosition({ h: 270, s: 100, l: 50 }, 200), [8, 100]);
  });

  it("maps saturation to the distance from the center", () => {
    close(wheelPosition({ h: 90, s: 50, l: 50 }, 200), [146, 100]);
  });

  it("ignores lightness", () => {
    expect(wheelPosition({ h: 40, s: 70, l: 10 }, 260)).toEqual(wheelPosition({ h: 40, s: 70, l: 90 }, 260));
  });
});
