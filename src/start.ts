import { createStart } from "@tanstack/react-start";

import { attachSupabaseAuth } from "@/integrations/supabase/auth-attacher";
import { cspNonceReportOnly } from "@/lib/csp-nonce-middleware";
import { legacyDomainRedirect } from "@/lib/legacy-domain";
import { noindexOffCanonical } from "@/lib/robots-middleware";

export const startInstance = createStart(() => ({
  functionMiddleware: [attachSupabaseAuth],
  // The redirect runs first: a request it sends away needs no CSP nonce nor robots header.
  requestMiddleware: [legacyDomainRedirect, cspNonceReportOnly, noindexOffCanonical],
}));
