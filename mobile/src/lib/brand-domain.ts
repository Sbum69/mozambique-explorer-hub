/**
 * Brand and public domain of the app. Tiny on purpose (no imports): the Home head and the page meta
 * read it without pulling app-info into their chunks.
 *
 * BRAND_DOMAIN_LIVE stays false until rovumago.com serves the app and apoio@rovumago.com receives
 * mail (docs/REBRAND.md). Turning it on:
 *   - moves canonical links, sitemap, Open Graph, JSON-LD and auth emails to rovumago.com;
 *   - sends exploreekaya.com and www.exploreekaya.com to rovumago.com with a 301 (legacy-domain.ts);
 *   - changes public/robots.txt (seo.test says so: copy robotsTxt() into it).
 */
export const BRAND_DOMAIN_LIVE = false;

export const BRAND_NAME = "Rovuma GO";
/** Subtitle of the logo, the same in Portuguese and English. */
export const BRAND_TAGLINE = "Explore Mozambique";
/** Former name, kept as alternateName in the structured data during the transition. */
export const LEGACY_BRAND_NAME = "EKAYA";

export const BRAND_HOST = "rovumago.com";
export const LEGACY_HOST = "exploreekaya.com";

export const CANONICAL_HOST = BRAND_DOMAIN_LIVE ? BRAND_HOST : LEGACY_HOST;
export const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;
