import { BRAND_COLORS, BRAND_MARK_SRC } from "@/lib/brand";
import { BRAND_NAME, BRAND_TAGLINE } from "@/lib/brand-domain";
import { cn } from "@/lib/utils";

type Props = {
  className?: string;
  /** Only the round icon (narrow spaces). */
  mark?: boolean;
  /** Always the dark-background version (over photos), whatever the theme. */
  onDark?: boolean;
  /** Adds the subtitle "Explore Mozambique" under the name (footer, sign-in). */
  tagline?: boolean;
};

/**
 * Rovuma GO logo: the round icon (raster, public/brand/mark-192.webp, from the designer's PNG) and the
 * name in League Spartan Bold, drawn in SVG so it scales with the height class. "ROVUMA" takes the
 * theme's text colour (black on sand, white on the night background, like the two logo files);
 * "GO" keeps the logo's amber in both themes. textLength fixes the width, so the fallback font shown
 * before League Spartan loads never changes the layout.
 */
export function BrandLogo({ className, mark = false, onDark = false, tagline = false }: Props) {
  const name = onDark ? "fill-white" : "fill-foreground";
  if (mark)
    return (
      <img
        src={BRAND_MARK_SRC}
        alt={BRAND_NAME}
        width={192}
        height={192}
        decoding="async"
        className={cn("block aspect-square w-auto shrink-0", className)}
      />
    );
  return (
    <svg
      viewBox={tagline ? "0 0 450 100" : "0 0 446 100"}
      role="img"
      aria-label={tagline ? `${BRAND_NAME} — ${BRAND_TAGLINE}` : BRAND_NAME}
      className={cn("block shrink-0", tagline ? "aspect-[450/100]" : "aspect-[446/100]", className)}
    >
      <image href={BRAND_MARK_SRC} x="0" y="0" width="100" height="100" />
      {tagline ? (
        <>
          <text
            x="118"
            y="52"
            textLength="314"
            lengthAdjust="spacingAndGlyphs"
            className={cn("font-brand", name)}
            fontSize="46"
            fontWeight="700"
          >
            ROVUMA <tspan fill={BRAND_COLORS.amber}>GO</tspan>
          </text>
          <rect x="118" y="63" width="332" height="1" fill={BRAND_COLORS.rule} />
          <text
            x="118"
            y="87"
            textLength="290"
            lengthAdjust="spacingAndGlyphs"
            className={cn("font-brand-sub", name)}
            fontSize="17"
          >
            EXPLORE MOZAMBIQUE
          </text>
        </>
      ) : (
        <text
          x="116"
          y="69"
          textLength="330"
          lengthAdjust="spacingAndGlyphs"
          className={cn("font-brand", name)}
          fontSize="54"
          fontWeight="700"
        >
          ROVUMA <tspan fill={BRAND_COLORS.amber}>GO</tspan>
        </text>
      )}
    </svg>
  );
}
