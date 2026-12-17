/**
 * Stripe events → the payment state in the database. A booking only becomes "paid" here, from a
 * signed webhook, never from the browser's return to success_url. The database function
 * stripe_apply_event (proposal 0094) does the rest: ignores repeated event ids (Stripe retries),
 * checks the amount and currency against the payment row and refuses going backwards (paid → expired).
 */
import { verifyStripeSignature } from "./stripe-signature";

export type PaymentEventStatus = "paid" | "processing" | "failed" | "expired" | "refunded";

export interface NormalizedEvent {
  eventId: string;
  type: string;
  status: PaymentEventStatus;
  sessionId: string | null;
  paymentIntent: string | null;
  /** Amount charged (smallest unit), for the paid check. */
  amount: number | null;
  currency: string | null;
  /** Total refunded so far, for charge.refunded. */
  refunded: number | null;
}

type Obj = Record<string, unknown>;
const str = (v: unknown) => (typeof v === "string" && v ? v : null);
const int = (v: unknown) => (typeof v === "number" && Number.isInteger(v) ? v : null);

/** The events we act on; anything else is acknowledged and ignored. */
export const HANDLED_EVENTS = [
  "checkout.session.completed",
  "checkout.session.async_payment_succeeded",
  "checkout.session.async_payment_failed",
  "checkout.session.expired",
  "charge.refunded",
] as const;

export function normalizeEvent(event: unknown): NormalizedEvent | null {
  const e = event as Obj;
  const eventId = str(e?.id);
  const type = str(e?.type);
  const o = ((e?.data as Obj | undefined)?.object ?? {}) as Obj;
  if (!eventId || !type) return null;
  const base = { eventId, type };
  switch (type) {
    case "checkout.session.completed":
    case "checkout.session.async_payment_succeeded":
    case "checkout.session.async_payment_failed":
    case "checkout.session.expired": {
      let status: PaymentEventStatus;
      if (type === "checkout.session.expired") status = "expired";
      else if (type === "checkout.session.async_payment_failed") status = "failed";
      else status = o.payment_status === "paid" ? "paid" : "processing";
      return {
        ...base,
        status,
        sessionId: str(o.id),
        paymentIntent: str(o.payment_intent),
        amount: int(o.amount_total),
        currency: str(o.currency),
        refunded: null,
      };
    }
    case "charge.refunded":
      return {
        ...base,
        status: "refunded",
        sessionId: null,
        paymentIntent: str(o.payment_intent),
        amount: int(o.amount),
        currency: str(o.currency),
        refunded: int(o.amount_refunded),
      };
    default:
      return null;
  }
}

/** Result of public.stripe_apply_event. */
export type ApplyResult = "applied" | "duplicate" | "unknown_payment" | "mismatch" | "stale";
export type ApplyEvent = (e: NormalizedEvent) => Promise<ApplyResult>;

/**
 * The whole webhook: signature, parsing, dispatch. Returns the HTTP status for Stripe:
 * 400 for a bad signature or body (Stripe shows it as failed), 500 when the database call fails
 * (Stripe retries), 200 otherwise, including ignored and duplicate events.
 */
export async function handleStripeWebhook(
  rawBody: string,
  signatureHeader: string | null,
  deps: { webhookSecret: string; apply: ApplyEvent; nowSeconds?: number },
): Promise<{ status: number; result: string }> {
  const sig = await verifyStripeSignature(
    rawBody,
    signatureHeader,
    deps.webhookSecret,
    deps.nowSeconds,
  );
  if (!sig.ok) return { status: 400, result: `signature_${sig.reason}` };
  let event: unknown;
  try {
    event = JSON.parse(rawBody);
  } catch {
    return { status: 400, result: "bad_json" };
  }
  const normalized = normalizeEvent(event);
  if (!normalized) return { status: 200, result: "ignored" };
  try {
    return { status: 200, result: await deps.apply(normalized) };
  } catch {
    return { status: 500, result: "apply_failed" };
  }
}
