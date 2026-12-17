/**
 * Card payments with Stripe (docs/PAGAMENTOS.md). Off: nothing here charges anyone until
 *  1. the payment SQL (docs/security/propostas/0094_payments_stripe.sql) is approved and applied,
 *  2. the server secrets exist (STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET; never in the repo or chat),
 *  3. PAYMENTS_ENABLED=true is set on the server.
 * Only test-mode keys (sk_test_…, rk_test_…) are accepted: a live key keeps payments off.
 */

export type PaymentsEnv = {
  PAYMENTS_ENABLED?: string;
  STRIPE_SECRET_KEY?: string;
  STRIPE_WEBHOOK_SECRET?: string;
  /** Destination charges to the business's connected account (Stripe Connect). Default off. */
  STRIPE_CONNECT_ENABLED?: string;
  /** Lower-case ISO code charged at Checkout; "mzn" until the Stripe account confirms otherwise. */
  STRIPE_CHARGE_CURRENCY?: string;
};

export type PaymentsConfig =
  | { enabled: false; reason: "flag_off" | "missing_secret" | "live_key" | "bad_currency" }
  | {
      enabled: true;
      secretKey: string;
      webhookSecret: string;
      connect: boolean;
      currency: ChargeCurrency;
    };

/** Currencies the plan considers (docs/PAGAMENTOS.md §2). */
export const CHARGE_CURRENCIES = ["mzn", "eur", "usd"] as const;
export type ChargeCurrency = (typeof CHARGE_CURRENCIES)[number];

const TEST_KEY = /^(sk|rk)_test_[A-Za-z0-9]+$/;
const WEBHOOK_SECRET = /^whsec_[A-Za-z0-9+/=]+$/;

export function isTestKey(key: string | undefined): boolean {
  return !!key && TEST_KEY.test(key.trim());
}

export function paymentsConfig(env: PaymentsEnv): PaymentsConfig {
  if ((env.PAYMENTS_ENABLED ?? "").trim().toLowerCase() !== "true") {
    return { enabled: false, reason: "flag_off" };
  }
  const secretKey = (env.STRIPE_SECRET_KEY ?? "").trim();
  const webhookSecret = (env.STRIPE_WEBHOOK_SECRET ?? "").trim();
  if (!secretKey || !WEBHOOK_SECRET.test(webhookSecret)) {
    return { enabled: false, reason: "missing_secret" };
  }
  if (!isTestKey(secretKey)) return { enabled: false, reason: "live_key" };
  const currency = (env.STRIPE_CHARGE_CURRENCY ?? "mzn").trim().toLowerCase();
  if (!(CHARGE_CURRENCIES as readonly string[]).includes(currency)) {
    return { enabled: false, reason: "bad_currency" };
  }
  return {
    enabled: true,
    secretKey,
    webhookSecret,
    connect: (env.STRIPE_CONNECT_ENABLED ?? "").trim().toLowerCase() === "true",
    currency: currency as ChargeCurrency,
  };
}

/** Server-side read of the environment (Cloudflare Workers with nodejs_compat). */
export function serverPaymentsConfig(): PaymentsConfig {
  return paymentsConfig({
    PAYMENTS_ENABLED: process.env["PAYMENTS_ENABLED"],
    STRIPE_SECRET_KEY: process.env["STRIPE_SECRET_KEY"],
    STRIPE_WEBHOOK_SECRET: process.env["STRIPE_WEBHOOK_SECRET"],
    STRIPE_CONNECT_ENABLED: process.env["STRIPE_CONNECT_ENABLED"],
    STRIPE_CHARGE_CURRENCY: process.env["STRIPE_CHARGE_CURRENCY"],
  });
}
