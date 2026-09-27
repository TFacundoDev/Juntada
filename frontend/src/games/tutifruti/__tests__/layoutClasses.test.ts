import { describe, expect, it } from "vitest";
import { STICKY_ACTION_BAR_CLEARANCE } from "../../../components/setup/StickyActionBar";
import { staggerClass } from "../utils/staggerClass";
import { STICKY_BAR_CLEARANCE_CLASS } from "../utils/stickyBarClearance";

describe("staggerClass", () => {
  it("delays each item 40ms after the previous one", () => {
    expect(staggerClass(0)).toContain("[animation-delay:0ms]");
    expect(staggerClass(3)).toContain("[animation-delay:120ms]");
  });

  it("caps the delay at the sixth item", () => {
    expect(staggerClass(5)).toContain("[animation-delay:200ms]");
    expect(staggerClass(40)).toContain("[animation-delay:200ms]");
  });

  it("doesn't animate with reduced motion", () => {
    expect(staggerClass(0)).toContain("motion-reduce:animate-none");
  });
});

describe("STICKY_BAR_CLEARANCE_CLASS", () => {
  it("matches the sticky bar's clearance (Tailwind spacing unit = 4px)", () => {
    const units = Number(STICKY_BAR_CLEARANCE_CLASS.replace("pb-", ""));
    expect(units * 4).toBe(STICKY_ACTION_BAR_CLEARANCE);
  });
});
