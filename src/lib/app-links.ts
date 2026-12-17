/**
 * Files that let links to the site open in the Rovuma GO app: Android App Links
 * (/.well-known/assetlinks.json) and iOS Universal Links (/.well-known/apple-app-site-association).
 *
 * Both depend on values that only exist once the store accounts do: the SHA-256 fingerprint of the
 * Play app signing certificate (Play Console > Test and release > App integrity) and the Apple Team ID
 * (developer.apple.com > Membership). They are read from server secrets, ANDROID_CERT_SHA256 (one or
 * more, comma separated) and APPLE_TEAM_ID; until they are set the files answer 404 and links simply
 * open in the browser. See docs/LOJAS.md.
 */
export const APP_ID = "com.rovumago.app";

const FINGERPRINT = /^([0-9A-F]{2}:){31}[0-9A-F]{2}$/;
const TEAM_ID = /^[A-Z0-9]{10}$/;

/** Paths that never open in the app (server endpoints). */
export const APP_LINK_EXCLUDED = ["/api/*", "/lovable/*"];

export function parseFingerprints(raw: string | undefined | null): string[] {
  return (raw ?? "")
    .split(",")
    .map((s) => s.trim().toUpperCase())
    .filter((s) => FINGERPRINT.test(s));
}

/** assetlinks.json body, or null when no valid fingerprint is configured. */
export function assetLinks(rawFingerprints: string | undefined | null) {
  const fingerprints = parseFingerprints(rawFingerprints);
  if (fingerprints.length === 0) return null;
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: APP_ID,
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
}

/** apple-app-site-association body, or null when the Team ID is missing or malformed. */
export function appleAppSiteAssociation(rawTeamId: string | undefined | null) {
  const teamId = (rawTeamId ?? "").trim().toUpperCase();
  if (!TEAM_ID.test(teamId)) return null;
  return {
    applinks: {
      details: [
        {
          appIDs: [`${teamId}.${APP_ID}`],
          components: [
            ...APP_LINK_EXCLUDED.map((path) => ({ "/": path, exclude: true })),
            { "/": "*" },
          ],
        },
      ],
    },
  };
}

/** JSON response for a well-known file; 404 while the secret is not set. */
export function wellKnownResponse(body: unknown): Response {
  if (body === null) {
    return new Response("Not found", {
      status: 404,
      headers: { "content-type": "text/plain; charset=utf-8", "cache-control": "no-store" },
    });
  }
  return new Response(JSON.stringify(body), {
    headers: {
      "content-type": "application/json",
      "cache-control": "public, max-age=3600",
    },
  });
}
