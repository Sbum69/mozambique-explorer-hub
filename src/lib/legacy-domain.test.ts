import { describe, expect, it } from "vitest";

import { legacyRedirectTarget } from "./legacy-domain";

describe("REBRAND: exploreekaya.com → rovumago.com", () => {
  it("does nothing while BRAND_DOMAIN_LIVE is off", () => {
    expect(legacyRedirectTarget("https://exploreekaya.com/itineraries", false)).toBeNull();
  });

  it("sends the old domain and both www to rovumago.com, keeping path and query", () => {
    expect(legacyRedirectTarget("https://exploreekaya.com/itinerary/abc?lang=en", true)).toBe(
      "https://rovumago.com/itinerary/abc?lang=en",
    );
    expect(legacyRedirectTarget("https://www.exploreekaya.com/", true)).toBe(
      "https://rovumago.com/",
    );
    expect(legacyRedirectTarget("https://www.rovumago.com/map", true)).toBe(
      "https://rovumago.com/map",
    );
  });

  it("keeps old auth links working (callback path and query preserved)", () => {
    expect(
      legacyRedirectTarget("https://exploreekaya.com/auth/callback?type=recovery&code=x", true),
    ).toBe("https://rovumago.com/auth/callback?type=recovery&code=x");
  });

  it("never redirects rovumago.com itself, previews or webhooks", () => {
    expect(legacyRedirectTarget("https://rovumago.com/", true)).toBeNull();
    expect(legacyRedirectTarget("https://ekaya-explore.lovable.app/", true)).toBeNull();
    expect(
      legacyRedirectTarget("https://exploreekaya.com/lovable/email/auth/webhook", true),
    ).toBeNull();
    expect(legacyRedirectTarget("https://exploreekaya.com/api/stripe/webhook", true)).toBeNull();
    expect(
      legacyRedirectTarget("https://exploreekaya.com/.well-known/apple-app-site-association", true),
    ).toBeNull();
  });
});
