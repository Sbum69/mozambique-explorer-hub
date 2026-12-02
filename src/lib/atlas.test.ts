import { describe, expect, it } from "vitest";
import { atlasPoint, formatCoords } from "./atlas";

describe("atlas projection", () => {
  it("places Ilha de Moçambique where the SVG draws it", () => {
    const p = atlasPoint(-15.03, 40.73);
    expect(p).not.toBeNull();
    expect(p!.x).toBeCloseTo((524.95 / 560) * 100, 1);
    expect(p!.y).toBeCloseTo((252.68 / 860) * 100, 1);
  });

  it("returns null outside the drawing and for invalid numbers", () => {
    expect(atlasPoint(38.7, -9.1)).toBeNull();
    expect(atlasPoint(Number.NaN, 35)).toBeNull();
  });

  it("formats coordinates in degrees and minutes", () => {
    expect(formatCoords(-15.03, 40.73)).toBe("15°02′S 40°44′E");
    expect(formatCoords(-25.97, 32.58)).toBe("25°58′S 32°35′E");
  });
});
