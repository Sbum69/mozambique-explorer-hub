import { describe, expect, it } from "vitest";

import { formatDay, isPastDay } from "./maputo-date";
import { REWARD_TERMS_TXT } from "./texts/reward-terms";

describe("reward deadline and cost help", () => {
  it("formats the last valid day without shifting it across time zones", () => {
    expect(formatDay("2026-12-31", "pt")).toBe("31 de dezembro de 2026");
    expect(formatDay("2026-12-31", "en")).toBe("31 December 2026");
  });

  it("a reward is expired only after its last valid day", () => {
    expect(isPastDay("2026-11-27", "2026-11-28")).toBe(true);
    expect(isPastDay("2026-11-28", "2026-11-28")).toBe(false);
    expect(isPastDay(null, "2026-11-28")).toBe(false);
  });

  it("the cost help uses only the documented point values, never money", () => {
    for (const lang of ["pt", "en"] as const) {
      const help = REWARD_TERMS_TXT[lang].costHelp;
      expect(help).toMatch(/100/);
      expect(help).toMatch(/150/);
      expect(help).toMatch(/20/);
      expect(help).not.toMatch(/MZN|USD|EUR|\$|€|metica/i);
    }
  });
});
