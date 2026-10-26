import { describe, expect, it } from "vitest";
import { sliderTracks } from "../utils/sliderTracks";
import { crossedStep } from "../utils/sliderFeedback";

describe("sliderTracks", () => {
  it("previews each slider against the other two values", () => {
    const t = sliderTracks({ h: 200, s: 60, l: 40 });
    expect(t.saturation).toBe("linear-gradient(90deg,hsl(200,0%,40%),hsl(200,100%,40%))");
    expect(t.lightness).toBe("linear-gradient(90deg,hsl(200,60%,0%),hsl(200,60%,50%),hsl(200,60%,100%))");
    expect(t.hue).toContain("hsl(0,60%,40%)");
    expect(t.hue).toContain("hsl(360,60%,40%)");
  });

  it("keeps the hue track colorful even for gray, black or white", () => {
    expect(sliderTracks({ h: 0, s: 0, l: 50 }).hue).toContain("hsl(120,35%,50%)");
    expect(sliderTracks({ h: 0, s: 80, l: 5 }).hue).toContain("hsl(120,80%,35%)");
    expect(sliderTracks({ h: 0, s: 80, l: 95 }).hue).toContain("hsl(120,80%,65%)");
  });
});

describe("crossedStep", () => {
  it("buzzes every 15° of hue", () => {
    expect(crossedStep("h", 14, 0)).toBe(false);
    expect(crossedStep("h", 15, 0)).toBe(true);
    expect(crossedStep("h", 100, 115)).toBe(true);
  });

  it("buzzes every 5 points of saturation or lightness", () => {
    expect(crossedStep("s", 4, 0)).toBe(false);
    expect(crossedStep("s", 5, 0)).toBe(true);
    expect(crossedStep("l", 45, 50)).toBe(true);
  });
});
