import { describe, expect, it } from "vitest";

import { MOTION_INIT_SCRIPT, allowedFor } from "./home-story-motion-gate";

describe("home motion gate", () => {
  it("static for reduced motion, data saver, ≤ 4 cores or ≤ 2 GB", () => {
    expect(allowedFor({ reducedMotion: true, cores: 8 })).toBe(false);
    expect(allowedFor({ reducedMotion: false, saveData: true, cores: 8 })).toBe(false);
    expect(allowedFor({ reducedMotion: false, cores: 4 })).toBe(false);
    expect(allowedFor({ reducedMotion: false, cores: 8, memoryGb: 2 })).toBe(false);
    expect(allowedFor({ reducedMotion: false, cores: 8, memoryGb: 4 })).toBe(true);
    expect(allowedFor({ reducedMotion: false })).toBe(true);
  });

  it("the <head> script checks the same four conditions", () => {
    for (const part of [
      "prefers-reduced-motion: reduce",
      "saveData",
      "hardwareConcurrency<=4",
      "deviceMemory<=2",
      'dataset.motion="off"',
    ])
      expect(MOTION_INIT_SCRIPT).toContain(part);
  });
});
