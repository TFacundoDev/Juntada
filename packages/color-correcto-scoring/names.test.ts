import { describe, expect, it } from "vitest";
import { colorName } from "./names";

describe("colorName", () => {
  it("names grays by lightness when saturation is low", () => {
    expect(colorName({ h: 200, s: 5, l: 10 })).toBe("casi negro");
    expect(colorName({ h: 200, s: 5, l: 90 })).toBe("casi blanco");
    expect(colorName({ h: 200, s: 5, l: 35 })).toBe("gris oscuro");
    expect(colorName({ h: 200, s: 5, l: 70 })).toBe("gris claro");
    expect(colorName({ h: 200, s: 11, l: 50 })).toBe("gris");
  });

  it("names every hue band", () => {
    const cases: [number, string][] = [
      [0, "rojo"],
      [11, "rojo"],
      [12, "naranja"],
      [40, "amarillo oscuro"],
      [60, "amarillo"],
      [70, "lima"],
      [120, "verde"],
      [160, "verde agua"],
      [180, "turquesa"],
      [205, "celeste"],
      [230, "azul"],
      [265, "violeta"],
      [300, "magenta"],
      [330, "rosa"],
      [350, "rojo"],
    ];
    for (const [h, name] of cases) expect(colorName({ h, s: 80, l: 50 }), `h=${h}`).toBe(name);
  });

  it("calls a light dark-yellow mostaza", () => {
    expect(colorName({ h: 45, s: 80, l: 56 })).toBe("mostaza");
    expect(colorName({ h: 45, s: 80, l: 55 })).toBe("amarillo oscuro");
  });

  it("adds oscuro, claro or apagado", () => {
    expect(colorName({ h: 230, s: 80, l: 27 })).toBe("azul oscuro");
    expect(colorName({ h: 230, s: 80, l: 73 })).toBe("azul claro");
    expect(colorName({ h: 230, s: 30, l: 50 })).toBe("azul apagado");
    expect(colorName({ h: 230, s: 38, l: 50 })).toBe("azul");
  });

  it("wraps hues outside 0-360", () => {
    expect(colorName({ h: 360, s: 80, l: 50 })).toBe("rojo");
    expect(colorName({ h: -10, s: 80, l: 50 })).toBe("rojo");
  });
});
