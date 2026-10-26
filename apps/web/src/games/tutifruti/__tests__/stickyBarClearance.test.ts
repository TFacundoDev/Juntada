import { describe, expect, it } from "vitest";
import { STICKY_ACTION_BAR_CLEARANCE } from "../../../components/setup/StickyActionBar";
import { STICKY_BAR_CLEARANCE_CLASS } from "../utils/stickyBarClearance";

describe("STICKY_BAR_CLEARANCE_CLASS", () => {
  it("matches the sticky bar's clearance (Tailwind spacing unit = 4px)", () => {
    const units = Number(STICKY_BAR_CLEARANCE_CLASS.replace("pb-", ""));
    expect(units * 4).toBe(STICKY_ACTION_BAR_CLEARANCE);
  });
});
