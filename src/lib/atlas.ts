/**
 * "Expedição" atlas: the real outline of Mozambique (Natural Earth, public domain) drawn in
 * public/atlas/mozambique-{light,dark}.svg, viewBox 560 × 860, Mercator projection fitted to the
 * country. `atlasPoint` places real coordinates (from the database) on that drawing, in percent of
 * the box, so pins can be absolutely positioned over the <img>. No tiles, no network.
 */
export const ATLAS_SIZE = { w: 560, h: 860 } as const;

export const ATLAS_SRC = {
  light: "/atlas/mozambique-light.svg",
  dark: "/atlas/mozambique-dark.svg",
} as const;

// d3.geoMercator().fitExtent([[60, 30], [530, 830]], Mozambique) — kept in sync with the SVG files.
const SCALE = 2534.8043112490077;
const TX = -1276.975601491019;
const TY = -420.0144489740836;

/** Position of a coordinate on the atlas, in % of width/height. null when outside the drawing. */
export function atlasPoint(lat: number, lng: number): { x: number; y: number } | null {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;
  const lambda = (lng * Math.PI) / 180;
  const phi = (lat * Math.PI) / 180;
  const px = SCALE * lambda + TX;
  const py = -SCALE * Math.log(Math.tan(Math.PI / 4 + phi / 2)) + TY;
  const x = (px / ATLAS_SIZE.w) * 100;
  const y = (py / ATLAS_SIZE.h) * 100;
  if (x < 0 || x > 100 || y < 0 || y > 100) return null;
  return { x, y };
}

/** "15°02′S 40°44′E" from decimal degrees (the mono readouts of the Expedição style). */
export function formatCoords(lat: number, lng: number): string {
  const part = (v: number, pos: string, neg: string) => {
    const abs = Math.abs(v);
    const deg = Math.floor(abs);
    const min = Math.round((abs - deg) * 60);
    const [d, m] = min === 60 ? [deg + 1, 0] : [deg, min];
    return `${d}°${String(m).padStart(2, "0")}′${v < 0 ? neg : pos}`;
  };
  return `${part(lat, "N", "S")} ${part(lng, "E", "W")}`;
}
