import { BRAND_NAME, CANONICAL_HOST } from "@/lib/brand-domain";

/** App version shown in Settings → About. Change it with each release. */
export const APP_VERSION = "0.9.0";

/** Public address of the app (canonical links, sitemap, Open Graph): see brand-domain.ts. */
export { BRAND_NAME, BRAND_TAGLINE, CANONICAL_HOST, CANONICAL_ORIGIN } from "@/lib/brand-domain";

/**
 * Turn on only when the support address receives mail (launch/email). The address follows the
 * domain flag (BRAND_DOMAIN_LIVE): apoio@rovumago.com.
 */
export const DOMAIN_EMAIL_LIVE = true;

/** Support contact published in the app (not in the legal texts: see LEGAL_SUPPORT_EMAIL). */
export const SUPPORT_EMAIL = DOMAIN_EMAIL_LIVE
  ? `apoio@${CANONICAL_HOST}`
  : "sheldonesmad@gmail.com";

/**
 * Contact written in the Terms and the Privacy Policy (apoio@rovumago.com since the legal version of
 * 2027-01-02). Changing it needs a new version of those texts (LEGAL_VERSIONS and
 * current_legal_versions() in a new migration).
 */
export const LEGAL_SUPPORT_EMAIL = DOMAIN_EMAIL_LIVE
  ? `apoio@${CANONICAL_HOST}`
  : "sheldonesmad@gmail.com";

/**
 * Who runs the platform, as shown in the Terms, the Privacy Policy, the footer and receipts. The name
 * changed to Rovuma GO with the legal version of 2027-01-02 (docs/legal/REBRAND-legal.md).
 * `nuit: null` = registration in progress; `phone: null` = not published.
 */
export const LEGAL_ENTITY = {
  name: BRAND_NAME,
  /** Product name used in the legal texts (follows `name`). */
  product: BRAND_NAME,
  /** false = the company is still being incorporated (shown as "em constituição"). */
  incorporated: false,
  responsible: "Sheldon Jasse" as string | null,
  nuit: null as string | null,
  phone: null as string | null,
  /** Country where the platform operates and is being incorporated. */
  country: { pt: "Moçambique", en: "Mozambique" },
};
