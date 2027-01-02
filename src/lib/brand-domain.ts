/**
 * Brand and public domain of the app. Tiny on purpose (no imports): the Home head and the page meta
 * read it without pulling app-info into their chunks.
 *
 * BRAND_DOMAIN_LIVE is on since 2027-01-02: rovumago.com serves the app and apoio@rovumago.com
 * receives mail (docs/REBRAND.md). With it on:
 *   - moves canonical links, sitemap, Open Graph, JSON-LD and auth emails to rovumago.com;
 *   - sends exploreekaya.com and www.exploreekaya.com to rovumago.com with a 301 (legacy-domain.ts);
 *   - changes public/robots.txt (seo.test says so: copy robotsTxt() into it).
 */
export const BRAND_DOMAIN_LIVE = true;

export const BRAND_NAME = "Rovuma GO";
/** Subtitle of the logo, the same in Portuguese and English. */
export const BRAND_TAGLINE = "Explore Mozambique";

export const BRAND_HOST = "rovumago.com";
/** Former domain: only redirected to BRAND_HOST (legacy-domain.ts), never shown. */
export const LEGACY_HOST = "exploreekaya.com";

export const CANONICAL_HOST = BRAND_DOMAIN_LIVE ? BRAND_HOST : LEGACY_HOST;

/**
 * Domain the auth emails are sent from (Lovable Emails, src/routes/lovable/email/auth/webhook.ts).
 * It changes apart from the brand flag because the sending subdomain must be verified first:
 * notify.exploreekaya.com is verified; notify.rovumago.com is not set up yet (no DNS on 2027-01-02).
 * Turn on only after Lovable → Cloud → Emails shows notify.rovumago.com as verified. Until then the
 * emails' text, links and footer already say Rovuma GO and rovumago.com; only the From address
 * (noreply@exploreekaya.com) keeps the former domain.
 */
export const EMAIL_SENDER_DOMAIN_LIVE = false;
export const EMAIL_SENDER_HOST = EMAIL_SENDER_DOMAIN_LIVE ? BRAND_HOST : LEGACY_HOST;
export const CANONICAL_ORIGIN = `https://${CANONICAL_HOST}`;
