/**
 * Minimal Stripe REST client (fetch + form encoding), enough for Checkout and refunds, without the
 * SDK. Every POST carries an Idempotency-Key, so a retry never creates a second session or refund.
 * Test mode only: the key comes from paymentsConfig(), which refuses live keys.
 */
import type { ChargeCurrency } from "./config";

export const STRIPE_API = "https://api.stripe.com/v1";

type FormValue = string | number | boolean | null | undefined | FormObject | FormValue[];
interface FormObject {
  [key: string]: FormValue;
}

/** Stripe's bracket notation: {a: {b: 1}, c: [x]} → a[b]=1&c[0]=x. Null/undefined are skipped. */
export function toForm(obj: FormObject, prefix = ""): URLSearchParams {
  const out = new URLSearchParams();
  const walk = (value: FormValue, key: string) => {
    if (value === null || value === undefined) return;
    if (Array.isArray(value)) value.forEach((v, i) => walk(v, `${key}[${i}]`));
    else if (typeof value === "object")
      Object.entries(value).forEach(([k, v]) => walk(v, key ? `${key}[${k}]` : k));
    else out.append(key, String(value));
  };
  walk(obj, prefix);
  return out;
}

export type StripeFetch = (url: string, init: RequestInit) => Promise<Response>;

export class StripeApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | undefined,
    message: string,
  ) {
    super(message);
  }
}

export async function stripePost<T>(
  path: string,
  body: FormObject,
  opts: { secretKey: string; idempotencyKey: string; fetchFn?: StripeFetch },
): Promise<T> {
  const res = await (opts.fetchFn ?? fetch)(`${STRIPE_API}${path}`, {
    method: "POST",
    headers: {
      authorization: `Bearer ${opts.secretKey}`,
      "content-type": "application/x-www-form-urlencoded",
      "idempotency-key": opts.idempotencyKey,
    },
    body: toForm(body).toString(),
  });
  const json = (await res.json().catch(() => ({}))) as {
    error?: { code?: string; message?: string };
  };
  if (!res.ok) {
    throw new StripeApiError(res.status, json.error?.code, json.error?.message ?? "STRIPE_ERROR");
  }
  return json as T;
}

export interface CheckoutInput {
  paymentId: string;
  bookingId: string;
  bookingCode: string;
  /** Amount in the smallest unit of `currency` (centavos for MZN). */
  amount: number;
  currency: ChargeCurrency;
  productName: string;
  customerEmail?: string | null;
  lang: "pt" | "en";
  successUrl: string;
  cancelUrl: string;
  /** Unix seconds, fixed per payment row (created_at + 60 min) so a retry sends identical
   *  parameters under the same idempotency key. Stripe accepts 30 min to 24 h after creation. */
  expiresAt: number;
  /** Stripe Connect destination charge: the business's account and the platform commission. */
  connect?: { destination: string; applicationFee: number } | null;
}

/** Checkout Session body (https://docs.stripe.com/api/checkout/sessions/create). Card, Apple Pay and
 *  Google Pay come from the Dashboard's payment-method settings (dynamic payment methods). */
export function checkoutSessionBody(input: CheckoutInput): FormObject {
  if (!Number.isInteger(input.amount) || input.amount <= 0) throw new Error("INVALID_AMOUNT");
  if (input.connect) {
    const fee = input.connect.applicationFee;
    if (!Number.isInteger(fee) || fee < 0 || fee >= input.amount) throw new Error("INVALID_FEE");
  }
  const metadata = { payment_id: input.paymentId, booking_id: input.bookingId };
  return {
    mode: "payment",
    client_reference_id: input.bookingId,
    customer_email: input.customerEmail ?? undefined,
    locale: input.lang === "pt" ? "pt" : "en",
    success_url: input.successUrl,
    cancel_url: input.cancelUrl,
    // An unpaid session expires and the webhook marks the payment expired.
    expires_at: input.expiresAt,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: input.currency,
          unit_amount: input.amount,
          product_data: { name: `${input.productName} · ${input.bookingCode}` },
        },
      },
    ],
    metadata,
    payment_intent_data: {
      metadata,
      ...(input.connect
        ? {
            application_fee_amount: input.connect.applicationFee,
            transfer_data: { destination: input.connect.destination },
          }
        : {}),
    },
  };
}

export interface CheckoutSession {
  id: string;
  url: string | null;
  payment_intent: string | null;
}

export function createCheckoutSession(
  input: CheckoutInput,
  opts: { secretKey: string; fetchFn?: StripeFetch },
) {
  return stripePost<CheckoutSession>("/checkout/sessions", checkoutSessionBody(input), {
    ...opts,
    // One live session per payment row: retries return the same session.
    idempotencyKey: `checkout:${input.paymentId}`,
  });
}

/** Full or partial refund; the key includes the amount so two different partial refunds can coexist. */
export function createRefund(
  input: {
    paymentId: string;
    paymentIntent: string;
    amount?: number;
    reason?: string;
    /** The charge was a Connect destination charge. */
    connect?: boolean;
  },
  opts: { secretKey: string; fetchFn?: StripeFetch },
) {
  return stripePost<{ id: string; status: string; amount: number }>(
    "/refunds",
    {
      payment_intent: input.paymentIntent,
      amount: input.amount,
      // Connect: give back the commission and pull the money back from the business too.
      refund_application_fee: input.connect ? true : undefined,
      reverse_transfer: input.connect ? true : undefined,
      metadata: { payment_id: input.paymentId, reason: input.reason },
    },
    { ...opts, idempotencyKey: `refund:${input.paymentId}:${input.amount ?? "full"}` },
  );
}
