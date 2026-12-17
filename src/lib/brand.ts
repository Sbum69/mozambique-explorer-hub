/**
 * Rovuma GO logo (designer's PNGs in brand/source/; no vector yet, docs/REBRAND.md). Colours sampled
 * from the logo files. Only the logo, the icons and the Open Graph image use them: the app palette
 * stays in styles.css (a proposal built from these colours is in docs/DESIGN.md, not applied).
 */
export const BRAND_COLORS = {
  red: "#C6062B", // sun and ring
  river: "#048B8D", // river, middle tone
  riverDeep: "#046365",
  riverLight: "#1CA5AA",
  map: "#03413E", // map of Mozambique
  orange: "#F9A302", // sand dunes
  orangeLight: "#FBCC5C",
  sand: "#F4EEE2", // background of the icon (the app's light background)
  amber: "#E0A030", // "GO" and the star in the full logo
  rule: "#CEBE98", // thin line between name and subtitle
  night: "#0B1512", // background of the dark logo file (the app's dark background)
} as const;

/** Round icon used by BrandLogo (192 px WebP, built by scripts/brand/generate-icons.ts). */
export const BRAND_MARK_SRC = "/brand/mark-192.webp";
