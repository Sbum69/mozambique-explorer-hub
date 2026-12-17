import { createFileRoute } from "@tanstack/react-router";

import { appleAppSiteAssociation, wellKnownResponse } from "@/lib/app-links";

// iOS Universal Links for the Rovuma GO app (src/lib/app-links.ts). Served without a redirect.
export const Route = createFileRoute("/.well-known/apple-app-site-association")({
  server: {
    handlers: {
      GET: () => wellKnownResponse(appleAppSiteAssociation(process.env["APPLE_TEAM_ID"])),
    },
  },
});
