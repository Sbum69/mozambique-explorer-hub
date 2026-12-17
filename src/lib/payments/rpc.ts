/**
 * Calls to the payment functions of proposal 0094. They are not in the generated types.ts yet:
 * types.ts is only updated after the SQL is approved and applied (CLAUDE.md §3), so these calls go
 * through an untyped wrapper with explicit argument and result types. Replace with the typed
 * client.rpc once types.ts has them.
 */
import type { ApplyResult, NormalizedEvent } from "./webhook";

type RpcClient = {
  rpc: (
    fn: string,
    args: Record<string, unknown>,
  ) => PromiseLike<{ data: unknown; error: { message: string } | null }>;
};

async function call<T>(client: unknown, fn: string, args: Record<string, unknown>): Promise<T> {
  const { data, error } = await (client as RpcClient).rpc(fn, args);
  if (error) throw new Error(error.message);
  return data as T;
}

/** Row returned by payment_start_checkout (signed-in customer, RLS context). */
export interface CheckoutStart {
  payment_id: string;
  booking_id: string;
  booking_code: string;
  amount_cents: number;
  currency: string;
  product_pt: string;
  product_en: string;
  customer_email: string | null;
  commission_cents: number;
  connect_account: string | null;
  created_at: string;
}

export async function startCheckout(client: unknown, bookingId: string, currency: string) {
  const rows = await call<CheckoutStart[]>(client, "payment_start_checkout", {
    _booking_id: bookingId,
    _currency: currency,
  });
  const row = rows?.[0];
  if (!row) throw new Error("PAYMENT_NOT_STARTED");
  return row;
}

/** Service role only: links the Stripe session to the payment row. */
export function attachSession(admin: unknown, paymentId: string, sessionId: string) {
  return call<boolean>(admin, "payment_attach_session", {
    _payment_id: paymentId,
    _session_id: sessionId,
  });
}

/** Service role only: applies one verified webhook event. */
export function applyStripeEvent(admin: unknown, e: NormalizedEvent) {
  return call<ApplyResult>(admin, "stripe_apply_event", {
    _event_id: e.eventId,
    _type: e.type,
    _status: e.status,
    _session_id: e.sessionId,
    _payment_intent: e.paymentIntent,
    _amount: e.amount,
    _currency: e.currency,
    _refunded: e.refunded,
  });
}
