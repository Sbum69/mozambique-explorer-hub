import { createFileRoute } from "@tanstack/react-router";

import { assetLinks, wellKnownResponse } from "@/lib/app-links";

// Android App Links for the Rovuma GO app (src/lib/app-links.ts).
export const Route = createFileRoute("/.well-known/assetlinks.json")({
  server: {
    handlers: {
      GET: () => wellKnownResponse(assetLinks(process.env["ANDROID_CERT_SHA256"])),
    },
  },
});
