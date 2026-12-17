import { createMiddleware } from "@tanstack/react-start";

import { BRAND_DOMAIN_LIVE, BRAND_HOST, LEGACY_HOST } from "@/lib/brand-domain";

/** Hosts sent to rovumago.com once the new domain is live. */
const REDIRECT_HOSTS = new Set([LEGACY_HOST, `www.${LEGACY_HOST}`, `www.${BRAND_HOST}`]);

/**
 * Machine endpoints keep answering on the old host: a 301 on a POST webhook would drop the call.
 * /lovable/ = auth email hook; /api/ = server webhooks (payments); /.well-known/ = app link files
 * (Apple does not follow redirects for apple-app-site-association, docs/LOJAS.md).
 */
const KEEP_PATHS = /^\/(lovable|api|\.well-known)\//;

/**
 * Where a request must go after the switch, or null to serve it here. Keeps the path and the query
 * (the browser keeps the #fragment, so old confirmation and recovery links still sign in).
 */
export function legacyRedirectTarget(rawUrl: string, live = BRAND_DOMAIN_LIVE): string | null {
  if (!live) return null;
  const url = new URL(rawUrl);
  if (!REDIRECT_HOSTS.has(url.hostname.toLowerCase())) return null;
  if (KEEP_PATHS.test(url.pathname)) return null;
  return `https://${BRAND_HOST}${url.pathname}${url.search}`;
}

/** 301 from exploreekaya.com (and both www) to rovumago.com, only with BRAND_DOMAIN_LIVE on. */
export const legacyDomainRedirect = createMiddleware({ type: "request" }).server(
  async ({ request, next }) => {
    const target = legacyRedirectTarget(request.url);
    if (!target) return next();
    return new Response(null, {
      status: 301,
      headers: { Location: target, "Cache-Control": "public, max-age=86400" },
    });
  },
);
