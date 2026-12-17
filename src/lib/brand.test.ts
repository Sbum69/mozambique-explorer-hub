import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import { BRAND_COLORS, BRAND_MARK_SRC } from "./brand";
import { BRAND_NAME, BRAND_TAGLINE } from "./brand-domain";

const pub = (f: string) => new URL(`../../public/${f}`, import.meta.url);

/** Width and height from a PNG header (IHDR). */
function pngSize(buf: Buffer): [number, number] {
  expect(buf.subarray(1, 4).toString("ascii")).toBe("PNG");
  return [buf.readUInt32BE(16), buf.readUInt32BE(20)];
}

describe("brand: Rovuma GO icons and manifest", () => {
  it("name and subtitle", () => {
    expect(BRAND_NAME).toBe("Rovuma GO");
    expect(BRAND_TAGLINE).toBe("Explore Mozambique");
  });

  it("favicon.ico holds 16, 32 and 48 px PNG images", () => {
    const ico = readFileSync(pub("favicon.ico"));
    expect(ico.readUInt16LE(2)).toBe(1);
    expect(ico.readUInt16LE(4)).toBe(3);
    expect([ico[6], ico[22], ico[38]]).toEqual([16, 32, 48]);
  });

  it("PWA, apple-touch and Open Graph images have the sizes the head and manifest announce", () => {
    for (const [f, w, h] of [
      ["icon-192.png", 192, 192],
      ["icon-512.png", 512, 512],
      ["icon-maskable-512.png", 512, 512],
      ["apple-touch-icon.png", 180, 180],
      ["og-image.png", 1200, 630],
    ] as const)
      expect(pngSize(readFileSync(pub(f))), f).toEqual([w, h]);
  });

  it("header mark is a small WebP", () => {
    const mark = readFileSync(pub(BRAND_MARK_SRC.slice(1)));
    expect(mark.subarray(8, 12).toString("ascii")).toBe("WEBP");
    expect(mark.length).toBeLessThan(16_000);
  });

  it("web manifest: name, colours and icons", () => {
    const m = JSON.parse(readFileSync(pub("site.webmanifest"), "utf8"));
    expect(m.short_name).toBe(BRAND_NAME);
    expect(m.name).toBe(`${BRAND_NAME} — ${BRAND_TAGLINE}`);
    expect(m.background_color).toBe(BRAND_COLORS.sand);
    const icons = m.icons.map((i: { src: string }) => i.src);
    expect(icons).toEqual(["/icon-192.png", "/icon-512.png", "/icon-maskable-512.png"]);
    expect(m.icons[2].purpose).toBe("maskable");
  });

  it("theme-color in the head and the manifest agree", () => {
    const m = JSON.parse(readFileSync(pub("site.webmanifest"), "utf8"));
    const root = readFileSync(new URL("../routes/__root.tsx", import.meta.url), "utf8");
    expect(root).toContain(`{ name: "theme-color", content: "${m.theme_color}" }`);
  });

  it("no file left from the former logo", () => {
    const root = readFileSync(new URL("../routes/__root.tsx", import.meta.url), "utf8");
    expect(root).not.toContain("favicon.svg");
  });

  it("icons stay reasonably small (detailed raster logo, no vector yet)", () => {
    for (const [f, max] of [
      ["favicon.ico", 8_000],
      ["icon-192.png", 20_000],
      ["icon-512.png", 90_000],
      ["icon-maskable-512.png", 45_000],
      ["apple-touch-icon.png", 14_000],
      ["og-image.png", 60_000],
    ] as const)
      expect(readFileSync(pub(f)).length, f).toBeLessThan(max);
  });
});
