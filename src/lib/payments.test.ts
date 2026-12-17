import { describe, expect, it, vi } from "vitest";

import { isTestKey, paymentsConfig } from "./payments/config";
import {
  checkoutSessionBody,
  createCheckoutSession,
  createRefund,
  StripeApiError,
  toForm,
  type CheckoutInput,
} from "./payments/stripe-api";
import {
  parseSignatureHeader,
  signStripePayload,
  verifyStripeSignature,
} from "./payments/stripe-signature";
import { handleStripeWebhook, normalizeEvent, type NormalizedEvent } from "./payments/webhook";

// Fake values with the right shape: never real keys.
const SK = "sk_test_FAKEFAKEFAKE0000";
const WH = "whsec_FAKEFAKEFAKE0000";

describe("payments config (flag off, test mode only)", () => {
  it("is off by default", () => {
    expect(paymentsConfig({})).toEqual({ enabled: false, reason: "flag_off" });
    expect(paymentsConfig({ STRIPE_SECRET_KEY: SK, STRIPE_WEBHOOK_SECRET: WH }).enabled).toBe(
      false,
    );
  });

  it("needs both secrets", () => {
    expect(paymentsConfig({ PAYMENTS_ENABLED: "true", STRIPE_SECRET_KEY: SK })).toEqual({
      enabled: false,
      reason: "missing_secret",
    });
  });

  it("refuses live keys", () => {
    expect(isTestKey("sk_live_abc")).toBe(false);
    expect(isTestKey("rk_test_abc")).toBe(true);
    expect(
      paymentsConfig({
        PAYMENTS_ENABLED: "true",
        STRIPE_SECRET_KEY: "sk_live_FAKE0000",
        STRIPE_WEBHOOK_SECRET: WH,
      }),
    ).toEqual({ enabled: false, reason: "live_key" });
  });

  it("accepts only MZN, EUR or USD and defaults to MZN", () => {
    const on = { PAYMENTS_ENABLED: "true", STRIPE_SECRET_KEY: SK, STRIPE_WEBHOOK_SECRET: WH };
    const c = paymentsConfig(on);
    expect(c.enabled && c.currency).toBe("mzn");
    expect(c.enabled && c.connect).toBe(false);
    expect(paymentsConfig({ ...on, STRIPE_CHARGE_CURRENCY: "GBP" })).toEqual({
      enabled: false,
      reason: "bad_currency",
    });
  });
});

describe("webhook signature", () => {
  const body = '{"id":"evt_1","type":"checkout.session.completed"}';
  const now = 1_800_000_000;

  it("accepts a correct signature", async () => {
    const header = await signStripePayload(body, WH, now);
    expect(await verifyStripeSignature(body, header, WH, now)).toEqual({
      ok: true,
      timestamp: now,
    });
  });

  it("accepts when one of several v1 values matches (secret rotation)", async () => {
    const good = await signStripePayload(body, WH, now);
    const header = `t=${now},v1=${"0".repeat(64)},${good.split(",")[1]}`;
    expect((await verifyStripeSignature(body, header, WH, now)).ok).toBe(true);
  });

  it("refuses a changed body, another secret, an old timestamp or a bad header", async () => {
    const header = await signStripePayload(body, WH, now);
    expect(await verifyStripeSignature(body + " ", header, WH, now)).toEqual({
      ok: false,
      reason: "mismatch",
    });
    expect((await verifyStripeSignature(body, header, "whsec_OTHER", now)).ok).toBe(false);
    expect(await verifyStripeSignature(body, header, WH, now + 301)).toEqual({
      ok: false,
      reason: "too_old",
    });
    expect(await verifyStripeSignature(body, "garbage", WH, now)).toEqual({
      ok: false,
      reason: "malformed",
    });
    expect(await verifyStripeSignature(body, null, WH, now)).toEqual({
      ok: false,
      reason: "malformed",
    });
  });

  it("parses the header and ignores other schemes", () => {
    expect(parseSignatureHeader(`t=12,v0=${"a".repeat(64)},v1=${"B".repeat(64)}`)).toEqual({
      timestamp: 12,
      v1: ["b".repeat(64)],
    });
  });
});

describe("Checkout session", () => {
  const input: CheckoutInput = {
    paymentId: "pay-1",
    bookingId: "book-1",
    bookingCode: "EK-123",
    amount: 150000,
    currency: "mzn",
    productName: "Passeio de dhow",
    customerEmail: null,
    lang: "pt",
    successUrl: "https://exploreekaya.com/bookings?payment=success",
    cancelUrl: "https://exploreekaya.com/bookings?payment=cancelled",
    expiresAt: 1_800_003_600,
  };

  it("encodes nested fields in Stripe's bracket notation", () => {
    expect(toForm({ a: { b: 1, c: [{ d: "x" }] }, e: undefined, f: null }).toString()).toBe(
      "a%5Bb%5D=1&a%5Bc%5D%5B0%5D%5Bd%5D=x",
    );
  });

  it("builds a one-line payment with metadata for the webhook", () => {
    const form = toForm(checkoutSessionBody(input));
    expect(form.get("mode")).toBe("payment");
    expect(form.get("line_items[0][price_data][currency]")).toBe("mzn");
    expect(form.get("line_items[0][price_data][unit_amount]")).toBe("150000");
    expect(form.get("metadata[payment_id]")).toBe("pay-1");
    expect(form.get("payment_intent_data[metadata][booking_id]")).toBe("book-1");
    expect(form.get("client_reference_id")).toBe("book-1");
    expect(form.get("locale")).toBe("pt");
    expect(form.get("expires_at")).toBe("1800003600");
    expect(form.has("customer_email")).toBe(false);
    expect(form.has("payment_intent_data[transfer_data][destination]")).toBe(false);
  });

  it("adds the Connect destination and commission only when asked", () => {
    const form = toForm(
      checkoutSessionBody({ ...input, connect: { destination: "acct_1", applicationFee: 15000 } }),
    );
    expect(form.get("payment_intent_data[transfer_data][destination]")).toBe("acct_1");
    expect(form.get("payment_intent_data[application_fee_amount]")).toBe("15000");
  });

  it("refuses bad amounts and fees", () => {
    expect(() => checkoutSessionBody({ ...input, amount: 0 })).toThrow("INVALID_AMOUNT");
    expect(() => checkoutSessionBody({ ...input, amount: 10.5 })).toThrow("INVALID_AMOUNT");
    expect(() =>
      checkoutSessionBody({ ...input, connect: { destination: "acct_1", applicationFee: 150000 } }),
    ).toThrow("INVALID_FEE");
  });

  it("sends an idempotency key per payment and the secret only in the header", async () => {
    const fetchFn = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({
        id: "cs_test_1",
        url: "https://checkout.stripe.com/x",
        payment_intent: null,
      }),
    );
    const session = await createCheckoutSession(input, { secretKey: SK, fetchFn });
    expect(session.id).toBe("cs_test_1");
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe("https://api.stripe.com/v1/checkout/sessions");
    const headers = init.headers as Record<string, string>;
    expect(headers["idempotency-key"]).toBe("checkout:pay-1");
    expect(headers.authorization).toBe(`Bearer ${SK}`);
    expect(String(init.body)).not.toContain(SK);
  });

  it("turns Stripe errors into StripeApiError", async () => {
    const fetchFn = vi.fn(async () =>
      Response.json({ error: { code: "amount_too_small", message: "too small" } }, { status: 400 }),
    );
    await expect(createCheckoutSession(input, { secretKey: SK, fetchFn })).rejects.toBeInstanceOf(
      StripeApiError,
    );
  });

  it("refunds with a key per amount and reverses Connect transfers only for Connect charges", async () => {
    const fetchFn = vi.fn(async (_url: string, _init: RequestInit) =>
      Response.json({ id: "re_1", status: "succeeded", amount: 5000 }),
    );
    await createRefund(
      { paymentId: "pay-1", paymentIntent: "pi_1", amount: 5000 },
      { secretKey: SK, fetchFn },
    );
    let init = fetchFn.mock.calls[0][1];
    expect((init.headers as Record<string, string>)["idempotency-key"]).toBe("refund:pay-1:5000");
    expect(String(init.body)).not.toContain("reverse_transfer");
    await createRefund(
      { paymentId: "pay-1", paymentIntent: "pi_1", connect: true },
      { secretKey: SK, fetchFn },
    );
    init = fetchFn.mock.calls[1][1];
    expect((init.headers as Record<string, string>)["idempotency-key"]).toBe("refund:pay-1:full");
    expect(String(init.body)).toContain("reverse_transfer=true");
  });
});

describe("webhook events", () => {
  const session = (type: string, extra: Record<string, unknown> = {}) => ({
    id: "evt_1",
    type,
    data: {
      object: {
        id: "cs_test_1",
        payment_intent: "pi_1",
        amount_total: 150000,
        currency: "mzn",
        payment_status: "paid",
        ...extra,
      },
    },
  });

  it("maps the Checkout events", () => {
    expect(normalizeEvent(session("checkout.session.completed"))?.status).toBe("paid");
    expect(
      normalizeEvent(session("checkout.session.completed", { payment_status: "unpaid" }))?.status,
    ).toBe("processing");
    expect(normalizeEvent(session("checkout.session.async_payment_succeeded"))?.status).toBe(
      "paid",
    );
    expect(normalizeEvent(session("checkout.session.async_payment_failed"))?.status).toBe("failed");
    expect(normalizeEvent(session("checkout.session.expired"))).toMatchObject({
      status: "expired",
      sessionId: "cs_test_1",
      amount: 150000,
      currency: "mzn",
    });
  });

  it("maps refunds and ignores other events", () => {
    expect(
      normalizeEvent({
        id: "evt_2",
        type: "charge.refunded",
        data: {
          object: {
            payment_intent: "pi_1",
            amount: 150000,
            amount_refunded: 50000,
            currency: "mzn",
          },
        },
      }),
    ).toMatchObject({ status: "refunded", paymentIntent: "pi_1", refunded: 50000 });
    expect(
      normalizeEvent({ id: "evt_3", type: "customer.created", data: { object: {} } }),
    ).toBeNull();
    expect(normalizeEvent({})).toBeNull();
  });

  it("only applies signed events and lets Stripe retry when the database fails", async () => {
    const now = 1_800_000_000;
    const body = JSON.stringify(session("checkout.session.completed"));
    const header = await signStripePayload(body, WH, now);
    const seen: NormalizedEvent[] = [];
    const apply = vi.fn(async (e: NormalizedEvent) => {
      seen.push(e);
      return "applied" as const;
    });
    expect(
      await handleStripeWebhook(body, header, { webhookSecret: WH, apply, nowSeconds: now }),
    ).toEqual({
      status: 200,
      result: "applied",
    });
    expect(seen[0]).toMatchObject({ eventId: "evt_1", status: "paid", amount: 150000 });

    // Forged: same body, no valid signature → nothing applied.
    apply.mockClear();
    expect(
      (
        await handleStripeWebhook(body, `t=${now},v1=${"0".repeat(64)}`, {
          webhookSecret: WH,
          apply,
          nowSeconds: now,
        })
      ).status,
    ).toBe(400);
    expect(apply).not.toHaveBeenCalled();

    const failing = vi.fn(async () => {
      throw new Error("db down");
    });
    expect(
      await handleStripeWebhook(body, header, {
        webhookSecret: WH,
        apply: failing,
        nowSeconds: now,
      }),
    ).toEqual({ status: 500, result: "apply_failed" });

    const other = JSON.stringify({ id: "evt_9", type: "customer.created", data: { object: {} } });
    expect(
      await handleStripeWebhook(other, await signStripePayload(other, WH, now), {
        webhookSecret: WH,
        apply,
        nowSeconds: now,
      }),
    ).toEqual({ status: 200, result: "ignored" });
  });
});
