import { createServerFn } from "@tanstack/react-start";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { CANONICAL_ORIGIN } from "@/lib/app-info";
import { serverPaymentsConfig } from "@/lib/payments/config";
import { attachSession, startCheckout } from "@/lib/payments/rpc";
import { createCheckoutSession } from "@/lib/payments/stripe-api";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Card payment of a confirmed booking with Stripe Checkout (test mode, docs/PAGAMENTOS.md).
 * Off while PAYMENTS_ENABLED is not "true": throws PAYMENTS_DISABLED and no screen calls it yet.
 * The amount comes from the booking's commission snapshot in the database, never from the browser.
 * The booking is only marked paid by the signed webhook (/api/stripe/webhook).
 */
export const createBookingCheckout = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { bookingId: string; lang: "pt" | "en" }) => {
    if (!input || !UUID.test(input.bookingId)) throw new Error("INVALID_BOOKING");
    return { bookingId: input.bookingId, lang: input.lang === "en" ? "en" : "pt" } as const;
  })
  .handler(async ({ data, context }) => {
    const config = serverPaymentsConfig();
    if (!config.enabled) throw new Error("PAYMENTS_DISABLED");

    // RLS context of the customer: the database checks ownership, status and amount.
    const start = await startCheckout(context.supabase, data.bookingId, config.currency);
    const back = `${CANONICAL_ORIGIN}/bookings?booking=${encodeURIComponent(start.booking_id)}`;
    const session = await createCheckoutSession(
      {
        paymentId: start.payment_id,
        bookingId: start.booking_id,
        bookingCode: start.booking_code,
        amount: start.amount_cents,
        currency: config.currency,
        productName: data.lang === "pt" ? start.product_pt : start.product_en,
        customerEmail: start.customer_email,
        lang: data.lang,
        successUrl: `${back}&payment=success`,
        cancelUrl: `${back}&payment=cancelled`,
        // The database reuses a pending payment only while it is younger than 20 minutes, so this
        // is always at least 40 minutes ahead (Stripe needs 30 minutes to 24 hours).
        expiresAt: Math.floor(new Date(start.created_at).getTime() / 1000) + 60 * 60,
        connect:
          config.connect && start.connect_account
            ? { destination: start.connect_account, applicationFee: start.commission_cents }
            : null,
      },
      { secretKey: config.secretKey },
    );
    if (!session.url) throw new Error("CHECKOUT_FAILED");

    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    await attachSession(supabaseAdmin, start.payment_id, session.id);
    return { url: session.url };
  });
