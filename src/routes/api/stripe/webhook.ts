import { createFileRoute } from "@tanstack/react-router";

import { serverPaymentsConfig } from "@/lib/payments/config";
import { applyStripeEvent } from "@/lib/payments/rpc";
import { handleStripeWebhook } from "@/lib/payments/webhook";

// Stripe webhook (docs/PAGAMENTOS.md). 404 while payments are off, so nothing is exposed.
export const Route = createFileRoute("/api/stripe/webhook")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const config = serverPaymentsConfig();
        if (!config.enabled) return new Response("Not found", { status: 404 });
        const rawBody = await request.text();
        const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
        const { status, result } = await handleStripeWebhook(
          rawBody,
          request.headers.get("stripe-signature"),
          {
            webhookSecret: config.webhookSecret,
            apply: (e) => applyStripeEvent(supabaseAdmin, e),
          },
        );
        return new Response(JSON.stringify({ result }), {
          status,
          headers: { "content-type": "application/json", "cache-control": "no-store" },
        });
      },
    },
  },
});
