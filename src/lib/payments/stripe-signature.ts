/**
 * Stripe webhook signature check (https://docs.stripe.com/webhooks#verify-manually), with WebCrypto so
 * it runs on Cloudflare Workers without the Stripe SDK. The header is
 *   Stripe-Signature: t=<unix seconds>,v1=<hex HMAC-SHA256 of "<t>.<raw body>">[,v1=…]
 * The raw body must be the exact bytes received: never re-serialise the JSON before checking.
 */

export const SIGNATURE_TOLERANCE_S = 300;

export type SignatureResult =
  | { ok: true; timestamp: number }
  | { ok: false; reason: "malformed" | "too_old" | "mismatch" };

export function parseSignatureHeader(header: string | null | undefined) {
  let timestamp: number | null = null;
  const v1: string[] = [];
  for (const part of (header ?? "").split(",")) {
    const i = part.indexOf("=");
    if (i < 0) continue;
    const key = part.slice(0, i).trim();
    const value = part.slice(i + 1).trim();
    if (key === "t" && /^\d+$/.test(value)) timestamp = Number(value);
    else if (key === "v1" && /^[0-9a-f]{64}$/i.test(value)) v1.push(value.toLowerCase());
  }
  return { timestamp, v1 };
}

async function hmacHex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(message)));
  return Array.from(sig, (b) => b.toString(16).padStart(2, "0")).join("");
}

/** Same-length strings compared without an early exit. */
function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function verifyStripeSignature(
  rawBody: string,
  header: string | null | undefined,
  secret: string,
  nowSeconds = Math.floor(Date.now() / 1000),
  toleranceSeconds = SIGNATURE_TOLERANCE_S,
): Promise<SignatureResult> {
  const { timestamp, v1 } = parseSignatureHeader(header);
  if (timestamp === null || v1.length === 0 || !secret) return { ok: false, reason: "malformed" };
  if (Math.abs(nowSeconds - timestamp) > toleranceSeconds) return { ok: false, reason: "too_old" };
  const expected = await hmacHex(secret, `${timestamp}.${rawBody}`);
  return v1.some((s) => constantTimeEqual(s, expected))
    ? { ok: true, timestamp }
    : { ok: false, reason: "mismatch" };
}

/** Builds a valid header (tests and local tooling only). */
export async function signStripePayload(rawBody: string, secret: string, timestamp: number) {
  return `t=${timestamp},v1=${await hmacHex(secret, `${timestamp}.${rawBody}`)}`;
}
